import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { api } from '@/api';
import { useJobPoller } from '@/hooks/useJobPoller';
import type { ContinueReadingEntry, Job, Novel } from '@/types';
import { clampChapterRange } from '@/utils/chapterRange';
import { getErrorMessage } from '@/utils/errors';
import {
  getStoredLibrarySort,
  getStoredLibraryViewMode,
  setStoredLibrarySort,
  setStoredLibraryViewMode,
} from '@/utils/storage';
import type {
  CrawlMode,
  LibrarySort,
  LibraryViewMode,
  PendingChapterBatch,
} from '../library.types';

const LIBRARY_PAGE_SIZE = 48;

export function useLibrary(onNotify: (msg: string) => void) {
  const [novels, setNovels] = useState<Novel[]>([]);
  const [continueReading, setContinueReading] = useState<ContinueReadingEntry[]>(
    [],
  );
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [viewMode, setViewModeState] = useState<LibraryViewMode>(() =>
    getStoredLibraryViewMode('grid'),
  );
  const [sortBy, setSortByState] = useState<LibrarySort>(() =>
    getStoredLibrarySort('updated'),
  );
  const [selectedDomain, setSelectedDomain] = useState<string>('all');
  const [crawlUrl, setCrawlUrl] = useState('');
  const [crawlMode, setCrawlMode] = useState<CrawlMode>('metadata');
  const [customFrom, setCustomFrom] = useState(1);
  const [customTo, setCustomTo] = useState(10);
  const [pendingBatch, setPendingBatch] = useState<PendingChapterBatch | null>(null);
  const [crawlingJob, setCrawlingJob] = useState<Job | null>(null);
  const [chapterBatchJob, setChapterBatchJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);

  const setViewMode = useCallback((mode: LibraryViewMode) => {
    setViewModeState(mode);
    setStoredLibraryViewMode(mode);
  }, []);

  const setSortBy = useCallback((sort: LibrarySort) => {
    setSortByState(sort);
    setStoredLibrarySort(sort);
  }, []);

  const loadContinueReading = useCallback(async () => {
    try {
      const items = await api.listReadingProgress(50);
      setContinueReading(items);
    } catch {
      // Non-fatal if backend doesn't have progress yet
    }
  }, []);

  const loadNovels = useCallback(
    async (query = search) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.listNovels(query, 0, LIBRARY_PAGE_SIZE);
        setNovels(res.items);
        setTotal(res.total);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load novels'));
      } finally {
        setLoading(false);
      }
    },
    [search],
  );

  const loadMoreNovels = useCallback(async () => {
    if (loading || loadingMore || novels.length >= total) return;
    setLoadingMore(true);
    setError(null);
    try {
      const res = await api.listNovels(search, novels.length, LIBRARY_PAGE_SIZE);
      setNovels((prev) => {
        const existing = new Set(prev.map((n) => n.id));
        const nextItems = res.items.filter((n) => !existing.has(n.id));
        return [...prev, ...nextItems];
      });
      setTotal(res.total);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load more novels'));
    } finally {
      setLoadingMore(false);
    }
  }, [loading, loadingMore, novels.length, total, search]);

  useEffect(() => {
    void loadContinueReading();
  }, [loadContinueReading]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadNovels(search);
    }, 200);
    return () => clearTimeout(timer);
  }, [search, loadNovels]);

  useJobPoller({
    job: crawlingJob,
    onUpdate: setCrawlingJob,
    onComplete: async (updated) => {
      if (updated.error) {
        setPendingBatch(null);
        onNotify(`Crawl failed: ${updated.error}`);
        return;
      }

      const novelId =
        typeof updated.extra?.novel_id === 'string'
          ? updated.extra.novel_id
          : null;

      if (pendingBatch && novelId) {
        const offset = Math.max(0, pendingBatch.start - 1);
        const limit = Math.max(1, pendingBatch.count);
        setPendingBatch(null);
        try {
          const page = await api.getNovelChapters(novelId, offset, limit);
          const ids = page.items.map((c) => c.id);
          if (ids.length > 0) {
            const batchJob = await api.createFetchChaptersJob(ids);
            setChapterBatchJob(batchJob);
            onNotify(
              `Novel added — fetching ${ids.length} chapter${ids.length === 1 ? '' : 's'}...`,
            );
          } else {
            onNotify('Novel added (no chapters in selected range)');
          }
        } catch (err) {
          onNotify(
            err instanceof Error
              ? `Novel added, but chapter fetch failed: ${err.message}`
              : 'Novel added, but failed to start chapter fetch',
          );
        }
      } else {
        setPendingBatch(null);
        onNotify('Novel crawled and added to library');
      }
      void loadNovels(search);
    },
  });

  useJobPoller({
    job: chapterBatchJob,
    onUpdate: setChapterBatchJob,
    onComplete: (updated) => {
      if (updated.error) {
        onNotify(`Chapter fetch finished with error: ${updated.error}`);
      } else {
        onNotify(`Fetched ${updated.done} chapter${updated.done === 1 ? '' : 's'}!`);
      }
      void loadNovels(search);
    },
  });

  const isBusy = Boolean(
    (crawlingJob && !crawlingJob.is_done) ||
      (chapterBatchJob && !chapterBatchJob.is_done),
  );

  const domains = useMemo(() => {
    const counts = new Map<string, number>();
    for (const novel of novels) {
      if (novel.domain) {
        counts.set(novel.domain, (counts.get(novel.domain) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([domain, count]) => ({ domain, count }));
  }, [novels]);

  const effectiveDomain = useMemo(() => {
    if (selectedDomain === 'all') return 'all';
    return domains.some((d) => d.domain === selectedDomain)
      ? selectedDomain
      : 'all';
  }, [domains, selectedDomain]);

  const progressByNovelId = useMemo(() => {
    const map = new Map<string, ContinueReadingEntry>();
    for (const entry of continueReading) {
      map.set(entry.novel_id, entry);
    }
    return map;
  }, [continueReading]);

  const visibleNovels = useMemo(() => {
    const filtered =
      effectiveDomain === 'all'
        ? novels
        : novels.filter((n) => n.domain === effectiveDomain);

    const sorted = [...filtered];
    if (sortBy === 'recent_read') {
      sorted.sort((a, b) => {
        const readA = progressByNovelId.get(a.id)?.updated_at ?? 0;
        const readB = progressByNovelId.get(b.id)?.updated_at ?? 0;
        if (readA !== readB) return readB - readA;
        return (b.updated_at || 0) - (a.updated_at || 0);
      });
    } else if (sortBy === 'title') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'chapters') {
      sorted.sort(
        (a, b) =>
          b.chapter_count - a.chapter_count || a.title.localeCompare(b.title),
      );
    } else {
      sorted.sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0));
    }
    return sorted;
  }, [novels, effectiveDomain, sortBy, progressByNovelId]);

  const hasMore = novels.length < total;

  async function handleCrawl(e: FormEvent) {
    e.preventDefault();
    const trimmed = crawlUrl.trim();
    if (!trimmed) return;
    setError(null);
    setChapterBatchJob(null);
    try {
      const fetchAll = crawlMode === 'all';
      let rangeLabel = '';
      if (crawlMode === 'custom') {
        const range = clampChapterRange(customFrom, customTo);
        setPendingBatch({ start: range.from, count: range.count });
        rangeLabel = `#${range.from}–#${range.to}`;
      } else {
        setPendingBatch(null);
      }
      const job = await api.createFetchNovelsJob([trimmed], fetchAll);
      setCrawlingJob(job);
      setCrawlUrl('');
      onNotify(
        crawlMode === 'custom'
          ? `Crawling novel (will fetch chapters ${rangeLabel})...`
          : fetchAll
            ? 'Crawling novel and all chapters...'
            : 'Crawling novel metadata...',
      );
    } catch (err) {
      setPendingBatch(null);
      setError(getErrorMessage(err, 'Failed to start crawl'));
    }
  }

  return {
    novels,
    continueReading,
    progressByNovelId,
    visibleNovels,
    total,
    hasMore,
    search,
    setSearch,
    loading,
    loadingMore,
    viewMode,
    setViewMode,
    sortBy,
    setSortBy,
    domains,
    selectedDomain: effectiveDomain,
    setSelectedDomain,
    crawlUrl,
    setCrawlUrl,
    crawlMode,
    setCrawlMode,
    customFrom,
    setCustomFrom,
    customTo,
    setCustomTo,
    crawlingJob,
    chapterBatchJob,
    isBusy,
    error,
    loadNovels,
    loadContinueReading,
    loadMoreNovels,
    handleCrawl,
  };
}
