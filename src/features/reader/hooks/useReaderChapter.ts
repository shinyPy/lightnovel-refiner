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
    job: res.job ?? null,
    content: res.content,
    next_id: res.next_id,
    previous_id: res.previous_id,
    language: res.language ?? null,
    translation_engine: res.translation_engine ?? null,
    is_localized: res.is_localized ?? false,
    word_count: res.word_count,
    has_paraphrased: res.has_paraphrased,
    is_paraphrased: res.is_paraphrased,
    paraphrase_job: res.paraphrase_job,
  };
}

interface UseReaderChapterOptions {
  chapterId: string;
  isMerged?: boolean;
  glossaryEnabled?: boolean;
  onChapterReset: () => void;
  onOpenAiSettings: () => void;
  onNotify: (msg: string) => void;
}

export function useReaderChapter({
  chapterId,
  isMerged = false,
  glossaryEnabled = true,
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
  const [activeLanguage, setActiveLanguage] = useState<string | null>(
    () =>
      getLocalReadingProgressByChapter(chapterId, isMerged)?.language ?? null,
  );
  const [toggleTargetLanguage, setToggleTargetLanguage] = useState<string>(
    () =>
      getLocalReadingProgressByChapter(chapterId, isMerged)?.language || 'en',
  );
  const [paraphraseJob, setParaphraseJob] = useState<Job | null>(null);
  const [startingParaphrase, setStartingParaphrase] = useState(false);
  const [translateJob, setTranslateJob] = useState<Job | null>(null);
  const [startingTranslate, setStartingTranslate] = useState(false);
  const [refetchJob, setRefetchJob] = useState<Job | null>(null);
  const [startingRefetch, setStartingRefetch] = useState(false);
  const [glossary, setGlossary] = useState<GlossaryMap>({});

  const preferredVersionRef = useRef(preferredVersion);
  preferredVersionRef.current = preferredVersion;

  const activeLanguageRef = useRef(activeLanguage);
  activeLanguageRef.current = activeLanguage;

  const glossaryEnabledRef = useRef(glossaryEnabled);
  glossaryEnabledRef.current = glossaryEnabled;

  // Sync default target language from translation settings when novel loads
  useEffect(() => {
    const novelId = data?.novel.id;
    let cancelled = false;
    const req = novelId
      ? api.getNovelTranslationSettings(novelId)
      : api.getTranslationSettings();
    req
      .then((res) => {
        if (cancelled) return;
        if (res.default_target_language && !activeLanguageRef.current) {
          setToggleTargetLanguage(res.default_target_language);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [data?.novel.id]);

  const onChapterResetRef = useRef(onChapterReset);
  onChapterResetRef.current = onChapterReset;

  const glossaryLang = activeLanguage || data?.novel.language || 'en';
  const activeVersion: ChapterVersion = data?.is_paraphrased
    ? 'paraphrased'
    : 'original';
  const isParaphrasing = Boolean(
    startingParaphrase || (paraphraseJob && !paraphraseJob.is_done),
  );
  const isTranslating = Boolean(
    startingTranslate ||
      (translateJob && !translateJob.is_done) ||
      (activeLanguage && data?.job && !data.job.is_done && !data.content),
  );
  const isRefetching = Boolean(
    startingRefetch || (refetchJob && !refetchJob.is_done),
  );

  const fetchRead = useCallback(
    async (
      autoFetch: boolean,
      version?: ChapterVersion,
      language?: string | null,
      applyGlossaryOverride?: boolean,
    ): Promise<ReadChapterResponse> => {
      const lang = language === undefined ? activeLanguageRef.current : language;
      const applyGlossary =
        applyGlossaryOverride === undefined
          ? glossaryEnabledRef.current
          : applyGlossaryOverride;
      if (isMerged) {
        const res = await api.readMergedChapter(
          chapterId,
          version,
          lang,
          autoFetch,
          applyGlossary,
        );
        return adaptMergedReadResponse(res);
      }
      return api.readChapter(chapterId, autoFetch, version, lang, applyGlossary);
    },
    [chapterId, isMerged],
  );

  const loadChapter = useCallback(
    async (
      versionOverride?: ChapterVersion,
      languageOverride?: string | null,
    ) => {
      const requestedVersion = versionOverride ?? preferredVersionRef.current;
      const requestedLang =
        languageOverride === undefined
          ? activeLanguageRef.current
          : languageOverride;
      setLoading(true);
      setError(null);
      onChapterResetRef.current();
      try {
        const res = await fetchRead(true, requestedVersion, requestedLang);
        setData(res);
        setParaphraseJob(res.paraphrase_job ?? null);
        if (res.novel.id) {
          const gl = await api.getNovelGlossaries(res.novel.id);
          setGlossary(
            resolveGlossaryForLanguage(gl, requestedLang || res.novel.language),
          );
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
    const localProgress = getLocalReadingProgressByChapter(chapterId, isMerged);
    const localVersion = localProgress?.version;
    if (localVersion && localVersion !== preferredVersionRef.current) {
      setPreferredVersion(localVersion);
      preferredVersionRef.current = localVersion;
    }
    const localLang = localProgress?.language ?? activeLanguageRef.current;
    if (localLang !== activeLanguageRef.current) {
      setActiveLanguage(localLang);
      activeLanguageRef.current = localLang;
    }
    setParaphraseJob(null);
    setTranslateJob(null);
    setRefetchJob(null);
    void loadChapter(localVersion, localLang);
  }, [chapterId, isMerged, loadChapter]);

  // Re-fetch current chapter immediately when glossary replacement is toggled on/off
  const prevGlossaryEnabledRef = useRef(glossaryEnabled);
  useEffect(() => {
    if (prevGlossaryEnabledRef.current === glossaryEnabled) return;
    prevGlossaryEnabledRef.current = glossaryEnabled;
    let cancelled = false;
    fetchRead(false, preferredVersionRef.current, activeLanguageRef.current, glossaryEnabled)
      .then((refreshed) => {
        if (!cancelled) setData(refreshed);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [glossaryEnabled, fetchRead]);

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
      setActiveLanguage(null);
      activeLanguageRef.current = null;
      const refreshed = await api.readChapter(chapterId, false, 'original', null);
      setData(refreshed);
      setRefetchJob(null);
      if (refreshed.novel.id) {
        const gl = await api.getNovelGlossaries(refreshed.novel.id);
        setGlossary(resolveGlossaryForLanguage(gl, refreshed.novel.language));
      }
      onNotify('Chapter refetched from source!');
    },
  });

  // Poll active translation background job
  useJobPoller({
    job: translateJob,
    onUpdate: setTranslateJob,
    onComplete: async (updated) => {
      if (updated.error) {
        onNotify(`Translation failed: ${updated.error}`);
        setTranslateJob(null);
        return;
      }
      const lang = activeLanguageRef.current;
      const refreshed = await fetchRead(false, 'original', lang);
      setData(refreshed);
      setTranslateJob(null);
      if (refreshed.novel.id) {
        const gl = await api.getNovelGlossaries(refreshed.novel.id);
        setGlossary(
          resolveGlossaryForLanguage(gl, lang || refreshed.novel.language),
        );
      }
      onNotify(
        refreshed.is_localized
          ? 'Chapter translated & localized!'
          : 'Chapter translated!',
      );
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
      const refreshed = await fetchRead(
        false,
        'paraphrased',
        activeLanguageRef.current,
      );
      setData(refreshed);
      setParaphraseJob(null);
      onNotify('Chapter paraphrased and glossary links preserved!');
    },
  });

  // Poll auto-fetch or auto-translate job for uncached chapter
  useJobPoller({
    job: data?.job,
    enabled: Boolean(data?.job && !data.job.is_done && !data.content),
    onComplete: (job) => {
      if (job.error) {
        setError(
          activeLanguageRef.current
            ? `Translation failed: ${job.error}`
            : `Fetch failed: ${job.error}`,
        );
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
      const refreshed = await fetchRead(
        false,
        nextVersion,
        activeLanguageRef.current,
      );
      setData(refreshed);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to switch version'));
    }
  }

  async function handleChangeLanguage(nextLang: string | null) {
    const normalized = nextLang ? nextLang.trim() : null;
    if (normalized) {
      setToggleTargetLanguage(normalized);
    }
    if (normalized === activeLanguageRef.current) return;
    setActiveLanguage(normalized);
    activeLanguageRef.current = normalized;
    setTranslateJob(null);
    await loadChapter(preferredVersionRef.current, normalized);
  }

  async function handleToggleLanguage() {
    if (activeLanguageRef.current) {
      await handleChangeLanguage(null);
    } else {
      await handleChangeLanguage(toggleTargetLanguage || 'en');
    }
  }

  async function handleRetranslate(force = true) {
    const lang = activeLanguageRef.current;
    if (!lang || isTranslating) return;
    setStartingTranslate(true);
    try {
      const job = isMerged
        ? await api.translateMergedChapter(chapterId, lang, force)
        : await api.translateChapter(chapterId, lang, force);
      setTranslateJob(job);
      onNotify(
        force
          ? 'Retranslating chapter in background...'
          : 'Translating chapter in background...',
      );
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 400 &&
        /API key/i.test(err.message)
      ) {
        onNotify('Configure your LLM API key in AI Settings first');
        onOpenAiSettings();
      } else {
        onNotify(getErrorMessage(err, 'Failed to start translation'));
      }
    } finally {
      setStartingTranslate(false);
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
    const lang = activeLanguageRef.current;
    try {
      const job = isMerged
        ? await api.paraphraseMergedChapter(chapterId, force, lang)
        : await api.paraphraseChapter(chapterId, force, lang);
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
    activeLanguage,
    toggleTargetLanguage,
    activeVersion,
    isTranslating,
    isParaphrasing,
    isRefetching,
    handleSwitchVersion,
    handleChangeLanguage,
    handleToggleLanguage,
    handleRetranslate,
    handleRefetch,
    handleParaphrase,
  };
}
