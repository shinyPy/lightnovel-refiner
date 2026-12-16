import { useCallback, useEffect, useState } from 'react';
import { api } from '@/api';
import { useJobPoller } from '@/hooks/useJobPoller';
import type {
  Artifact,
  Chapter,
  GlossaryMap,
  Job,
  MergeChaptersPreviewResponse,
  MergedChapter,
  Novel,
  ReadingProgress,
} from '@/types';
import { clampChapterRange } from '@/utils/chapterRange';
import { copyChapterAsRichText } from '@/utils/clipboard';
import { getErrorMessage } from '@/utils/errors';
import { resolveGlossaryForLanguage } from '@/utils/glossary';
import { getLocalReadingProgressByNovel } from '@/utils/storage';

export const NOVEL_CHAPTER_PAGE_SIZE = 50;

interface UseNovelDetailOptions {
  novelId: string;
  onNotify: (msg: string) => void;
}

export function useNovelDetail({ novelId, onNotify }: UseNovelDetailOptions) {
  const [novel, setNovel] = useState<Novel | null>(null);
  const [readingProgress, setReadingProgress] = useState<ReadingProgress | null>(
    () => getLocalReadingProgressByNovel(novelId),
  );
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [firstChapter, setFirstChapter] = useState<Chapter | null>(null);
  const [chapterTotal, setChapterTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [formats, setFormats] = useState<string[]>([]);
  const [selectedFormat, setSelectedFormat] = useState('epub');
  const [useParaphrased, setUseParaphrased] = useState(true);
  const [displayLanguage, setDisplayLanguage] = useState<string | null>(null);
  const [exportLanguage, setExportLanguage] = useState<string | null>(null);
  const [availableLanguages, setAvailableLanguages] = useState<string[]>([]);
  const [novelTranslateJob, setNovelTranslateJob] = useState<Job | null>(null);
  const [startingNovelTranslate, setStartingNovelTranslate] = useState(false);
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

  // Merged chapters (non-destructive virtual layer)
  const [mergedChapters, setMergedChapters] = useState<MergedChapter[]>([]);
  const [firstMergedChapter, setFirstMergedChapter] =
    useState<MergedChapter | null>(null);
  const [mergedTotal, setMergedTotal] = useState(0);
  const [mergedOffset, setMergedOffset] = useState(0);
  const [mergeFrom, setMergeFrom] = useState(1);
  const [mergeTo, setMergeTo] = useState(20);
  const [mergePreview, setMergePreview] =
    useState<MergeChaptersPreviewResponse | null>(null);
  const [previewingMerge, setPreviewingMerge] = useState(false);
  const [applyingMerge, setApplyingMerge] = useState(false);
  const [clearingMerge, setClearingMerge] = useState(false);
  const [copyingChapterId, setCopyingChapterId] = useState<string | null>(null);
  const [copiedChapterId, setCopiedChapterId] = useState<string | null>(null);

  const glossaryLang = displayLanguage || novel?.language || 'en';
  const isTranslatingNovel = Boolean(
    startingNovelTranslate || (novelTranslateJob && !novelTranslateJob.is_done),
  );

  const loadMerged = useCallback(
    async (nextMergedOffset = mergedOffset, langOverride = displayLanguage) => {
      try {
        const res = await api.getNovelMergedChapters(
          novelId,
          nextMergedOffset,
          NOVEL_CHAPTER_PAGE_SIZE,
          langOverride,
        );
        setMergedChapters(res.items);
        setMergedTotal(res.total);
        if (nextMergedOffset === 0) {
          setFirstMergedChapter(res.items[0] ?? null);
        }
      } catch {
        // Non-fatal if backend is older or merged table empty
      }
    },
    [novelId, mergedOffset, displayLanguage],
  );

  const loadAll = useCallback(
    async (nextOffset = offset, langOverride = displayLanguage) => {
      setLoading(true);
      setError(null);
      try {
        const [n, ch, art, fmts, gl, merged, remoteProgress, langs] =
          await Promise.all([
            api.getNovel(novelId, langOverride),
            api.getNovelChapters(
              novelId,
              nextOffset,
              NOVEL_CHAPTER_PAGE_SIZE,
              langOverride,
            ),
            api.getNovelArtifacts(novelId),
            api.getEnabledFormats(),
            api.getNovelGlossaries(novelId),
            api
              .getNovelMergedChapters(
                novelId,
                mergedOffset,
                NOVEL_CHAPTER_PAGE_SIZE,
                langOverride,
              )
              .catch(() => ({
                total: 0,
                offset: 0,
                limit: NOVEL_CHAPTER_PAGE_SIZE,
                items: [],
              })),
            api.getReadingProgress(novelId).catch(() => null),
            api.getNovelLanguages(novelId).catch(() => []),
          ]);
        setAvailableLanguages(langs);
        const localProgress = getLocalReadingProgressByNovel(novelId);
        if (remoteProgress && localProgress) {
          setReadingProgress(
            remoteProgress.updated_at >= localProgress.updated_at
              ? remoteProgress
              : localProgress,
          );
        } else {
          setReadingProgress(remoteProgress ?? localProgress);
        }
        setNovel(n);
        setChapters(ch.items);
        if (nextOffset === 0) {
          setFirstChapter(ch.items[0] ?? null);
        }
        setChapterTotal(ch.total);
        setMergedChapters(merged.items);
        if (mergedOffset === 0) {
          setFirstMergedChapter(merged.items[0] ?? null);
        }
        setMergedTotal(merged.total);
        setMergeTo((prev) => (ch.total > 0 && prev > ch.total ? ch.total : prev));
        setArtifacts(art);
        setFormats(fmts);
        setSelectedFormat((prev) =>
          fmts.length > 0 && !fmts.includes(prev) ? fmts[0] : prev,
        );
        setGlossary(resolveGlossaryForLanguage(gl, langOverride || n.language));
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load novel'));
      } finally {
        setLoading(false);
      }
    },
    [novelId, offset, mergedOffset, displayLanguage],
  );

  useEffect(() => {
    void loadAll(offset);
  }, [loadAll, offset]);

  useEffect(() => {
    void loadMerged(mergedOffset);
  }, [loadMerged, mergedOffset]);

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

  useJobPoller({
    job: novelTranslateJob,
    onUpdate: setNovelTranslateJob,
    onComplete: (updated) => {
      setNovelTranslateJob(null);
      if (updated.error) {
        onNotify(`Novel translation failed: ${updated.error}`);
      } else {
        onNotify('Novel title & synopsis translated!');
        void loadAll(offset);
      }
    },
  });

  function handleChangeDisplayLanguage(nextLang: string | null) {
    setDisplayLanguage(nextLang);
    setExportLanguage(nextLang);
  }

  async function handleTranslateNovelInfo(targetLang?: string | null) {
    const lang = targetLang ?? displayLanguage;
    if (!lang || isTranslatingNovel) return;
    setStartingNovelTranslate(true);
    try {
      const job = await api.translateNovel(novelId, lang, true);
      setNovelTranslateJob(job);
      onNotify(`Translating novel title & synopsis into ${lang.toUpperCase()}...`);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to start novel translation'));
    } finally {
      setStartingNovelTranslate(false);
    }
  }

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
        exportLanguage,
      );
      setExportJob(job);
      onNotify(
        `Building ${selectedFormat.toUpperCase()}${exportLanguage ? ` (${exportLanguage.toUpperCase()})` : ''} (${useParaphrased ? 'preferring paraphrased chapters + ' : ''}glossary terms)...`,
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

  async function handlePreviewMerge() {
    if (previewingMerge || applyingMerge) return;
    const range = clampChapterRange(mergeFrom, mergeTo);
    setPreviewingMerge(true);
    try {
      const res = await api.previewNovelMergedChapters(novelId, {
        start_serial: range.from,
        end_serial: range.to,
      });
      setMergePreview(res);
      onNotify(
        `Scanned ${res.scanned_sections} section${res.scanned_sections === 1 ? '' : 's'} → detected ${res.detected_chapters} chapter${res.detected_chapters === 1 ? '' : 's'}`,
      );
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to preview merge'));
    } finally {
      setPreviewingMerge(false);
    }
  }

  async function handleApplyMerge() {
    if (applyingMerge) return;
    const range = clampChapterRange(mergeFrom, mergeTo);
    setApplyingMerge(true);
    try {
      const created = await api.applyNovelMergedChapters(novelId, {
        start_serial: range.from,
        end_serial: range.to,
      });
      setMergePreview(null);
      setMergedOffset(0);
      await loadMerged(0);
      onNotify(
        `Saved ${created.length} merged chapter${created.length === 1 ? '' : 's'} (raw chapters untouched)`,
      );
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to apply merge'));
    } finally {
      setApplyingMerge(false);
    }
  }

  async function handleClearMerged() {
    if (clearingMerge) return;
    setClearingMerge(true);
    try {
      const res = await api.clearNovelMergedChapters(novelId);
      setMergePreview(null);
      setMergedOffset(0);
      setMergedChapters([]);
      setFirstMergedChapter(null);
      setMergedTotal(0);
      onNotify(`Cleared ${res.deleted} merged chapter${res.deleted === 1 ? '' : 's'}`);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to clear merged chapters'));
    } finally {
      setClearingMerge(false);
    }
  }

  function markCopied(id: string) {
    setCopiedChapterId(id);
    window.setTimeout(() => {
      setCopiedChapterId((prev) => (prev === id ? null : prev));
    }, 1800);
  }

  function resolveCopyTarget(ch: Pick<Chapter, 'has_paraphrased' | 'translated_languages' | 'has_translated_paraphrased'>) {
    const langs = ch.translated_languages ?? [];
    const targetLang =
      displayLanguage && langs.includes(displayLanguage)
        ? displayLanguage
        : langs.length > 0
          ? langs[0]
          : null;
    const version: 'paraphrased' | 'original' = targetLang
      ? ch.has_translated_paraphrased
        ? 'paraphrased'
        : 'original'
      : ch.has_paraphrased
        ? 'paraphrased'
        : 'original';
    return { targetLang, version };
  }

  function formatCopyVariant(
    targetLang: string | null,
    isParaphrased?: boolean,
  ): string {
    if (targetLang) {
      const code = targetLang.toUpperCase();
      return isParaphrased ? `transphrased ${code}, ` : `translated ${code}, `;
    }
    return isParaphrased ? 'paraphrased, ' : '';
  }

  async function handleCopyChapter(ch: Chapter) {
    if (copyingChapterId) return;
    setCopyingChapterId(ch.id);
    try {
      const { targetLang, version } = resolveCopyTarget(ch);
      const res = await api.readChapter(ch.id, false, version, targetLang);
      if (!res.content) {
        onNotify('Chapter is not downloaded yet — fetch it first');
        return;
      }
      await copyChapterAsRichText(res.chapter.title, res.content);
      markCopied(ch.id);
      const variant = formatCopyVariant(res.language ?? targetLang, res.is_paraphrased);
      onNotify(`Copied "${res.chapter.title}" (${variant}RTF/rich text)`);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to copy chapter'));
    } finally {
      setCopyingChapterId(null);
    }
  }

  async function handleCopyMergedChapter(ch: MergedChapter) {
    if (copyingChapterId) return;
    setCopyingChapterId(ch.id);
    try {
      const { targetLang, version } = resolveCopyTarget(ch);
      const res = await api.readMergedChapter(ch.id, version, targetLang, false);
      if (!res.content) {
        onNotify('Merged chapter content is unavailable');
        return;
      }
      await copyChapterAsRichText(res.chapter.title, res.content);
      markCopied(ch.id);
      const variant = formatCopyVariant(res.language ?? targetLang, res.is_paraphrased);
      onNotify(`Copied "${res.chapter.title}" (${variant}RTF/rich text)`);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to copy merged chapter'));
    } finally {
      setCopyingChapterId(null);
    }
  }

  return {
    novel,
    readingProgress,
    chapters,
    firstChapter: firstChapter ?? chapters[0],
    chapterTotal,
    offset,
    setOffset,
    mergedChapters,
    firstMergedChapter: firstMergedChapter ?? mergedChapters[0],
    mergedTotal,
    mergedOffset,
    setMergedOffset,
    mergeFrom,
    setMergeFrom,
    mergeTo,
    setMergeTo,
    mergePreview,
    setMergePreview,
    previewingMerge,
    applyingMerge,
    clearingMerge,
    copyingChapterId,
    copiedChapterId,
    artifacts,
    formats,
    selectedFormat,
    setSelectedFormat,
    useParaphrased,
    setUseParaphrased,
    displayLanguage,
    exportLanguage,
    setExportLanguage,
    availableLanguages,
    isTranslatingNovel,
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
    handleChangeDisplayLanguage,
    handleTranslateNovelInfo,
    handleExport,
    handleSaveGlossary,
    handlePreviewMerge,
    handleApplyMerge,
    handleClearMerged,
    handleCopyChapter,
    handleCopyMergedChapter,
  };
}
