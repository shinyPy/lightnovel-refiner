import { useEffect, useState, type FormEvent } from 'react';
import { Book, Loader2, Plus, RefreshCw, Search } from 'lucide-react';
import { api, staticUrl } from '../api';
import type { Job, Novel } from '../types';

interface Props {
  onSelectNovel: (novelId: string) => void;
  onNotify: (msg: string) => void;
}

type CrawlMode = 'metadata' | 'custom' | 'all';

interface PendingChapterBatch {
  start: number;
  count: number;
}

export function LibraryView({ onSelectNovel, onNotify }: Props) {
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

  async function loadNovels(q = search) {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listNovels(q, 0, 48);
      setNovels(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load novels');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadNovels(search);
    }, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => {
    if (!crawlingJob || crawlingJob.is_done) return;
    const interval = setInterval(async () => {
      try {
        const updated = await api.getJob(crawlingJob.id);
        setCrawlingJob(updated);
        if (updated.is_done) {
          clearInterval(interval);
          if (updated.error) {
            setPendingBatch(null);
            onNotify(`Crawl failed: ${updated.error}`);
          } else {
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
          }
        }
      } catch {
        clearInterval(interval);
      }
    }, 1500);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crawlingJob?.id, crawlingJob?.is_done]);

  useEffect(() => {
    if (!chapterBatchJob || chapterBatchJob.is_done) return;
    const interval = setInterval(async () => {
      try {
        const updated = await api.getJob(chapterBatchJob.id);
        setChapterBatchJob(updated);
        if (updated.is_done) {
          clearInterval(interval);
          if (updated.error) {
            onNotify(`Chapter fetch finished with error: ${updated.error}`);
          } else {
            onNotify(`Fetched ${updated.done} chapter${updated.done === 1 ? '' : 's'}!`);
          }
          void loadNovels(search);
        }
      } catch {
        clearInterval(interval);
      }
    }, 1500);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterBatchJob?.id, chapterBatchJob?.is_done]);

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
      if (crawlMode === 'custom') {
        const fromCh = Math.max(1, customFrom);
        const toCh = Math.max(fromCh, customTo);
        const count = Math.min(200, toCh - fromCh + 1);
        setPendingBatch({ start: fromCh, count });
      } else {
        setPendingBatch(null);
      }
      const job = await api.createFetchNovelsJob([trimmed], fetchAll);
      setCrawlingJob(job);
      setCrawlUrl('');
      onNotify(
        crawlMode === 'custom'
          ? `Crawling novel (will fetch chapters #${Math.max(1, customFrom)}–#${Math.max(customFrom, customTo)})...`
          : fetchAll
            ? 'Crawling novel and all chapters...'
            : 'Crawling novel metadata...',
      );
    } catch (err) {
      setPendingBatch(null);
      setError(err instanceof Error ? err.message : 'Failed to start crawl');
    }
  }

  return (
    <div className="container stack" style={{ gap: 20 }}>
      <form className="card stack" onSubmit={handleCrawl}>
        <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>Crawl a Novel</div>
            <div className="muted">
              Paste a novel URL (e.g. wtr-lab.com) to fetch metadata and chapters
            </div>
          </div>

          <div className="segmented" role="group" aria-label="Chapter fetch mode">
            <button
              type="button"
              className={crawlMode === 'metadata' ? 'active' : ''}
              onClick={() => setCrawlMode('metadata')}
            >
              Metadata only
            </button>
            <button
              type="button"
              className={crawlMode === 'custom' ? 'active' : ''}
              onClick={() => setCrawlMode('custom')}
            >
              Custom
            </button>
            <button
              type="button"
              className={crawlMode === 'all' ? 'active' : ''}
              onClick={() => setCrawlMode('all')}
            >
              All chapters
            </button>
          </div>
        </div>

        {crawlMode === 'custom' && (
          <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
            <label className="row muted" style={{ gap: 6, fontSize: 13 }}>
              <span>From #</span>
              <input
                className="input"
                type="number"
                min={1}
                value={customFrom}
                onChange={(e) => {
                  const next = Math.max(1, Number(e.target.value) || 1);
                  setCustomFrom(next);
                  if (customTo < next) setCustomTo(next);
                }}
                style={{ width: 84, padding: '6px 8px' }}
              />
            </label>
            <label className="row muted" style={{ gap: 6, fontSize: 13 }}>
              <span>To #</span>
              <input
                className="input"
                type="number"
                min={customFrom}
                value={customTo}
                onChange={(e) => setCustomTo(Math.max(1, Number(e.target.value) || 1))}
                style={{ width: 84, padding: '6px 8px' }}
              />
            </label>
            <span className="muted" style={{ fontSize: 12.5 }}>
              ({Math.max(1, customTo - customFrom + 1)} chapters)
            </span>
          </div>
        )}

        <div className="crawl-input-row">
          <input
            className="input"
            placeholder="https://wtr-lab.com/en/novel/..."
            value={crawlUrl}
            onChange={(e) => setCrawlUrl(e.target.value)}
            required
          />
          <button className="btn btn-primary" type="submit" disabled={isBusy}>
            {isBusy ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}
            Crawl
          </button>
        </div>

        {crawlingJob && !crawlingJob.is_done && (
          <div className="muted">
            Crawling novel metadata ({crawlingJob.done}/{crawlingJob.total || '?'})...
          </div>
        )}
        {chapterBatchJob && !chapterBatchJob.is_done && (
          <div className="muted">
            Fetching chapters ({chapterBatchJob.done}/{chapterBatchJob.total || '?'})...
          </div>
        )}
      </form>

      <div className="library-filter-row">
        <div className="row library-search">
          <Search size={16} className="muted" />
          <input
            className="input"
            placeholder="Search library..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="row-between" style={{ gap: 10 }}>
          <span className="muted">{total} novels</span>
          <button className="btn btn-sm" onClick={() => void loadNovels(search)}>
            <RefreshCw size={13} />
            Refresh
          </button>
        </div>
      </div>

      {error && <div style={{ color: 'var(--danger)', fontSize: 13.5 }}>{error}</div>}

      {loading ? (
        <div className="muted" style={{ padding: 40, textAlign: 'center' }}>
          Loading library...
        </div>
      ) : novels.length === 0 ? (
        <div className="card muted" style={{ padding: 40, textAlign: 'center' }}>
          No novels found. Paste a URL above to crawl your first novel.
        </div>
      ) : (
        <div className="novel-grid">
          {novels.map((novel) => {
            const cover = novel.cover_available ? staticUrl(novel.cover_file) : null;
            return (
              <div
                key={novel.id}
                className="novel-card"
                onClick={() => onSelectNovel(novel.id)}
              >
                {cover ? (
                  <img
                    className="novel-cover"
                    src={cover}
                    alt={novel.title}
                    loading="lazy"
                  />
                ) : (
                  <div className="novel-cover">
                    <Book size={36} />
                  </div>
                )}
                <div className="novel-card-body">
                  <div className="novel-card-title">{novel.title}</div>
                  {novel.authors && (
                    <div className="muted" style={{ fontSize: 12.5 }}>
                      {novel.authors}
                    </div>
                  )}
                  <div className="row-between" style={{ marginTop: 6 }}>
                    <span className="pill">{novel.domain}</span>
                    <span className="muted" style={{ fontSize: 12 }}>
                      {novel.chapter_count} ch
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
