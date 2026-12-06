import { useCallback, useEffect, useState } from 'react';
import { api } from '@/api';
import { useJobPoller } from '@/hooks/useJobPoller';
import type { Artifact, Chapter, GlossaryMap, Job, Novel } from '@/types';
import { clampChapterRange } from '@/utils/chapterRange';
import { getErrorMessage } from '@/utils/errors';
import { resolveGlossaryForLanguage } from '@/utils/glossary';

export const NOVEL_CHAPTER_PAGE_SIZE = 50;

interface UseNovelDetailOptions {
  novelId: string;
  onNotify: (msg: string) => void;
}

export function useNovelDetail({ novelId, onNotify }: UseNovelDetailOptions) {
  const [novel, setNovel] = useState<Novel | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [chapterTotal, setChapterTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [formats, setFormats] = useState<string[]>([]);
  const [selectedFormat, setSelectedFormat] = useState('epub');
  const [useParaphrased, setUseParaphrased] = useState(true);
  const [exportJob, setExportJob] = useState<Job | null>(null);
  const [fetchFrom, setFetchFrom] = useState(1);
  const [fetchTo, setFetchTo] = useState(10);
  const [fetchChaptersJob, setFetchChaptersJob] = useState<Job | null>(null);
  const [startingBatchFetch, setStartingBatchFetch] = useState(false);
  const [glossary, setGlossary] = useState<GlossaryMap>({});
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [savingGlossary, setSavingGlossary] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const glossaryLang = novel?.language || 'en';

  const loadAll = useCallback(
    async (nextOffset = offset) => {
      setLoading(true);
      setError(null);
      try {
        const [n, ch, art, fmts, gl] = await Promise.all([
          api.getNovel(novelId),
          api.getNovelChapters(novelId, nextOffset, NOVEL_CHAPTER_PAGE_SIZE),
          api.getNovelArtifacts(novelId),
          api.getEnabledFormats(),
          api.getNovelGlossaries(novelId),
        ]);
        setNovel(n);
        setChapters(ch.items);
        setChapterTotal(ch.total);
        setArtifacts(art);
        setFormats(fmts);
        setSelectedFormat((prev) =>
          fmts.length > 0 && !fmts.includes(prev) ? fmts[0] : prev,
        );
        setGlossary(resolveGlossaryForLanguage(gl, n.language));
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load novel'));
      } finally {
        setLoading(false);
      }
    },
    [novelId, offset],
  );

  useEffect(() => {
    void loadAll(offset);
  }, [loadAll, offset]);

  useJobPoller({
    job: exportJob,
    onUpdate: setExportJob,
    onComplete: async (updated) => {
      if (updated.error) {
        onNotify(`Export failed: ${updated.error}`);
      } else {
        onNotify('Export ready to download!');
        const art = await api.getNovelArtifacts(novelId);
        setArtifacts(art);
      }
    },
  });

  useJobPoller({
    job: fetchChaptersJob,
    onUpdate: setFetchChaptersJob,
    onComplete: (updated) => {
      if (updated.error) {
        onNotify(`Chapter fetch finished with error: ${updated.error}`);
      } else {
        onNotify(`Fetched ${updated.done} chapter${updated.done === 1 ? '' : 's'}!`);
      }
      void loadAll(offset);
    },
  });

  async function handleFetchRange() {
    if (startingBatchFetch || (fetchChaptersJob && !fetchChaptersJob.is_done)) return;
    const range = clampChapterRange(fetchFrom, fetchTo);
    setStartingBatchFetch(true);
    try {
      const page = await api.getNovelChapters(novelId, range.offset, range.count);
      const ids = page.items.map((c) => c.id);
      if (ids.length === 0) {
        onNotify('No chapters found in that range');
        return;
      }
      const job = await api.createFetchChaptersJob(ids);
      setFetchChaptersJob(job);
      onNotify(
        `Fetching ${ids.length} chapter${ids.length === 1 ? '' : 's'} (#${range.from}–#${range.from + ids.length - 1})...`,
      );
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to start chapter fetch'));
    } finally {
      setStartingBatchFetch(false);
    }
  }

  async function handleExport() {
    try {
      const job = await api.createMakeArtifactsJob(
        novelId,
        [selectedFormat],
        useParaphrased,
      );
      setExportJob(job);
      onNotify(
        `Building ${selectedFormat.toUpperCase()} (${useParaphrased ? 'preferring paraphrased chapters + ' : ''}glossary terms)...`,
      );
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to start export'));
    }
  }

  async function handleSaveGlossary(updated: GlossaryMap) {
    setSavingGlossary(true);
    try {
      const saved = await api.updateNovelGlossary(novelId, glossaryLang, updated);
      setGlossary(saved);
      setGlossaryOpen(false);
      onNotify('Glossary saved — reader & future exports updated');
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to save glossary'));
    } finally {
      setSavingGlossary(false);
    }
  }

  return {
    novel,
    chapters,
    chapterTotal,
    offset,
    setOffset,
    artifacts,
    formats,
    selectedFormat,
    setSelectedFormat,
    useParaphrased,
    setUseParaphrased,
    exportJob,
    fetchFrom,
    setFetchFrom,
    fetchTo,
    setFetchTo,
    fetchChaptersJob,
    startingBatchFetch,
    glossary,
    glossaryLang,
    glossaryOpen,
    setGlossaryOpen,
    savingGlossary,
    loading,
    error,
    loadAll,
    handleFetchRange,
    handleExport,
    handleSaveGlossary,
  };
}
