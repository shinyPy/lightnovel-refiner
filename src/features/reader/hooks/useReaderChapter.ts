import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, api } from '@/api';
import { useJobPoller } from '@/hooks/useJobPoller';
import type {
  ChapterVersion,
  GlossaryMap,
  Job,
  ReadChapterResponse,
  ReadMergedChapterResponse,
} from '@/types';
import { getErrorMessage } from '@/utils/errors';
import { resolveGlossaryForLanguage } from '@/utils/glossary';
import { getLocalReadingProgressByChapter } from '@/utils/storage';

export function adaptMergedReadResponse(
  res: ReadMergedChapterResponse,
): ReadChapterResponse {
  return {
    novel: res.novel,
    chapter: {
      id: res.chapter.id,
      novel_id: res.chapter.novel_id,
      serial: res.chapter.serial,
      title: res.chapter.title,
      url: '',
      is_done: true,
      is_available: res.chapter.is_available,
      has_paraphrased: res.chapter.has_paraphrased,
    },
    content: res.content,
    next_id: res.next_id,
    previous_id: res.previous_id,
    word_count: res.word_count,
    has_paraphrased: res.has_paraphrased,
    is_paraphrased: res.is_paraphrased,
    paraphrase_job: res.paraphrase_job,
  };
}

interface UseReaderChapterOptions {
  chapterId: string;
  isMerged?: boolean;
  onChapterReset: () => void;
  onOpenAiSettings: () => void;
  onNotify: (msg: string) => void;
}

export function useReaderChapter({
  chapterId,
  isMerged = false,
  onChapterReset,
  onOpenAiSettings,
  onNotify,
}: UseReaderChapterOptions) {
  const [data, setData] = useState<ReadChapterResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [preferredVersion, setPreferredVersion] = useState<ChapterVersion>(
    () =>
      getLocalReadingProgressByChapter(chapterId, isMerged)?.version ??
      'paraphrased',
  );
  const [paraphraseJob, setParaphraseJob] = useState<Job | null>(null);
  const [startingParaphrase, setStartingParaphrase] = useState(false);
  const [refetchJob, setRefetchJob] = useState<Job | null>(null);
  const [startingRefetch, setStartingRefetch] = useState(false);
  const [glossary, setGlossary] = useState<GlossaryMap>({});

  const preferredVersionRef = useRef(preferredVersion);
  preferredVersionRef.current = preferredVersion;

  const onChapterResetRef = useRef(onChapterReset);
  onChapterResetRef.current = onChapterReset;

  const glossaryLang = data?.novel.language || 'en';
  const activeVersion: ChapterVersion = data?.is_paraphrased
    ? 'paraphrased'
    : 'original';
  const isParaphrasing = Boolean(
    startingParaphrase || (paraphraseJob && !paraphraseJob.is_done),
  );
  const isRefetching = Boolean(
    startingRefetch || (refetchJob && !refetchJob.is_done),
  );

  const fetchRead = useCallback(
    async (autoFetch: boolean, version?: ChapterVersion): Promise<ReadChapterResponse> => {
      if (isMerged) {
        const res = await api.readMergedChapter(chapterId, version);
        return adaptMergedReadResponse(res);
      }
      return api.readChapter(chapterId, autoFetch, version);
    },
    [chapterId, isMerged],
  );

  const loadChapter = useCallback(
    async (versionOverride?: ChapterVersion) => {
      const requestedVersion = versionOverride ?? preferredVersionRef.current;
      setLoading(true);
      setError(null);
      onChapterResetRef.current();
      try {
        const res = await fetchRead(true, requestedVersion);
        setData(res);
        setParaphraseJob(res.paraphrase_job ?? null);
        if (res.novel.id) {
          const gl = await api.getNovelGlossaries(res.novel.id);
          setGlossary(resolveGlossaryForLanguage(gl, res.novel.language));
        }
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load chapter'));
      } finally {
        setLoading(false);
      }
    },
    [fetchRead],
  );

  useEffect(() => {
    const localVersion =
      getLocalReadingProgressByChapter(chapterId, isMerged)?.version;
    if (localVersion && localVersion !== preferredVersionRef.current) {
      setPreferredVersion(localVersion);
      preferredVersionRef.current = localVersion;
    }
    setParaphraseJob(null);
    setRefetchJob(null);
    void loadChapter(localVersion);
  }, [chapterId, isMerged, loadChapter]);

  // Poll active refetch background job
  useJobPoller({
    job: refetchJob,
    onUpdate: setRefetchJob,
    onComplete: async (updated) => {
      if (updated.error) {
        onNotify(`Refetch failed: ${updated.error}`);
        return;
      }
      setPreferredVersion('original');
      const refreshed = await api.readChapter(chapterId, false, 'original');
      setData(refreshed);
      setRefetchJob(null);
      if (refreshed.novel.id) {
        const gl = await api.getNovelGlossaries(refreshed.novel.id);
        setGlossary(resolveGlossaryForLanguage(gl, refreshed.novel.language));
      }
      onNotify('Chapter refetched from source!');
    },
  });

  // Poll active paraphrase background job
  useJobPoller({
    job: paraphraseJob,
    onUpdate: setParaphraseJob,
    onComplete: async (updated) => {
      if (updated.error) {
        onNotify(`Paraphrase failed: ${updated.error}`);
        return;
      }
      setPreferredVersion('paraphrased');
      const refreshed = await fetchRead(false, 'paraphrased');
      setData(refreshed);
      setParaphraseJob(null);
      onNotify('Chapter paraphrased and glossary links preserved!');
    },
  });

  // Poll auto-fetch job for uncached chapter
  useJobPoller({
    job: data?.job,
    enabled: Boolean(data?.job && !data.job.is_done && !data.content),
    onComplete: (job) => {
      if (job.error) {
        setError(`Fetch failed: ${job.error}`);
      } else {
        void loadChapter();
      }
    },
  });

  async function handleSwitchVersion(nextVersion: ChapterVersion) {
    if (!data || nextVersion === activeVersion) return;
    if (nextVersion === 'paraphrased' && !data.has_paraphrased) return;
    setPreferredVersion(nextVersion);
    onChapterResetRef.current();
    try {
      const refreshed = await fetchRead(false, nextVersion);
      setData(refreshed);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to switch version'));
    }
  }

  async function handleRefetch() {
    if (isMerged || isRefetching) return;
    setStartingRefetch(true);
    setError(null);
    try {
      const job = await api.fetchChapter(chapterId, true);
      setRefetchJob(job);
      onNotify('Refetching chapter from source...');
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to start refetch'));
    } finally {
      setStartingRefetch(false);
    }
  }

  async function handleParaphrase(force: boolean) {
    if (!data?.content || isParaphrasing) return;
    setStartingParaphrase(true);
    try {
      const job = isMerged
        ? await api.paraphraseMergedChapter(chapterId, force)
        : await api.paraphraseChapter(chapterId, force);
      setParaphraseJob(job);
      onNotify(
        force
          ? 'Regenerating paraphrased chapter in background...'
          : 'Paraphrasing chapter in background...',
      );
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 400 &&
        /API key/i.test(err.message)
      ) {
        onNotify('Configure your LLM API key in AI Editor Settings first');
        onOpenAiSettings();
      } else {
        onNotify(getErrorMessage(err, 'Failed to start paraphrasing'));
      }
    } finally {
      setStartingParaphrase(false);
    }
  }

  return {
    data,
    setData,
    loading,
    error,
    glossary,
    setGlossary,
    glossaryLang,
    activeVersion,
    isParaphrasing,
    isRefetching,
    handleSwitchVersion,
    handleRefetch,
    handleParaphrase,
  };
}
