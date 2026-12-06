import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from '@/api';
import { useJobPoller } from '@/hooks/useJobPoller';
import type { Job, Novel } from '@/types';
import { clampChapterRange } from '@/utils/chapterRange';
import { getErrorMessage } from '@/utils/errors';
import type { CrawlMode, PendingChapterBatch } from '../library.types';

export function useLibrary(onNotify: (msg: string) => void) {
  const [novels, setNovels] = useState<Novel[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [crawlUrl, setCrawlUrl] = useState('');
  const [crawlMode, setCrawlMode] = useState<CrawlMode>('metadata');
  const [customFrom, setCustomFrom] = useState(1);
  const [customTo, setCustomTo] = useState(10);
  const [pendingBatch, setPendingBatch] = useState<PendingChapterBatch | null>(null);
  const [crawlingJob, setCrawlingJob] = useState<Job | null>(null);
  const [chapterBatchJob, setChapterBatchJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadNovels = useCallback(
    async (query = search) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.listNovels(query, 0, 48);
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
    total,
    search,
    setSearch,
    loading,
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
    handleCrawl,
  };
}
