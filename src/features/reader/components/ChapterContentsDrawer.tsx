import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Crosshair,
  List,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { api } from '@/api';
import { getErrorMessage } from '@/utils/errors';

interface ChapterSummary {
  id: string;
  serial: number;
  title: string;
  is_available?: boolean;
  has_paraphrased?: boolean;
}

interface ChapterContentsDrawerProps {
  novelId: string;
  novelTitle: string;
  currentChapterId: string;
  isMerged: boolean;
  onSelectChapter: (chapterId: string) => void;
  onClose: () => void;
}

const chapterListCache = new Map<string, ChapterSummary[]>();
const CONCURRENT_BATCH_SIZE = 6;

export function ChapterContentsDrawer({
  novelId,
  novelTitle,
  currentChapterId,
  isMerged,
  onSelectChapter,
  onClose,
}: ChapterContentsDrawerProps) {
  const cacheKey = `${novelId}:${isMerged ? 'merged' : 'raw'}`;
  const cached = chapterListCache.get(cacheKey);

  const [chapters, setChapters] = useState<ChapterSummary[]>(() => cached ?? []);
  const [total, setTotal] = useState<number>(() => cached?.length ?? 0);
  const [loadingInitial, setLoadingInitial] = useState(!cached);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

  const activeItemRef = useRef<HTMLButtonElement | null>(null);
  const hasAutoScrolledRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    hasAutoScrolledRef.current = false;

    const existing = chapterListCache.get(cacheKey);
    if (existing) {
      setChapters(existing);
      setTotal(existing.length);
      setLoadingInitial(false);
      setLoadingMore(false);
      setError(null);
      return;
    }

    const pageSize = isMerged ? 200 : 100;

    async function fetchPage(offset: number) {
      if (isMerged) {
        const res = await api.getNovelMergedChapters(novelId, offset, pageSize);
        return {
          total: res.total,
          items: res.items.map((ch) => ({
            id: ch.id,
            serial: ch.serial,
            title: ch.title,
            is_available: ch.is_available,
            has_paraphrased: ch.has_paraphrased,
          })),
        };
      }
      const res = await api.getNovelChapters(novelId, offset, pageSize);
      return {
        total: res.total,
        items: res.items.map((ch) => ({
          id: ch.id,
          serial: ch.serial,
          title: ch.title,
          is_available: ch.is_available,
          has_paraphrased: ch.has_paraphrased,
        })),
      };
    }

    async function loadAll() {
      setLoadingInitial(true);
      setError(null);
      try {
        const first = await fetchPage(0);
        if (cancelled) return;

        let accumulated = [...first.items];
        setTotal(first.total);
        setChapters(accumulated);
        setLoadingInitial(false);

        if (first.total <= pageSize) {
          chapterListCache.set(cacheKey, accumulated);
          return;
        }

        setLoadingMore(true);
        const offsets: number[] = [];
        for (let off = pageSize; off < first.total; off += pageSize) {
          offsets.push(off);
        }

        for (let i = 0; i < offsets.length; i += CONCURRENT_BATCH_SIZE) {
          const batchOffsets = offsets.slice(i, i + CONCURRENT_BATCH_SIZE);
          const batchResults = await Promise.all(
            batchOffsets.map((off) => fetchPage(off)),
          );
          if (cancelled) return;

          const nextItems = batchResults.flatMap((r) => r.items);
          accumulated = [...accumulated, ...nextItems];
          setChapters(accumulated);
        }

        if (!cancelled) {
          chapterListCache.set(cacheKey, accumulated);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Failed to load chapters'));
          setLoadingInitial(false);
        }
      } finally {
        if (!cancelled) {
          setLoadingMore(false);
        }
      }
    }

    void loadAll();
    return () => {
      cancelled = true;
    };
  }, [cacheKey, isMerged, novelId]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return chapters;
    return chapters.filter(
      (ch) =>
        String(ch.serial).includes(q) || ch.title.toLowerCase().includes(q),
    );
  }, [chapters, filter]);

  const hasCurrentChapter = useMemo(
    () => chapters.some((ch) => ch.id === currentChapterId),
    [chapters, currentChapterId],
  );

  // Auto-scroll to the active chapter once it is rendered
  useEffect(() => {
    if (hasAutoScrolledRef.current || filter.trim() || !hasCurrentChapter) return;
    if (activeItemRef.current) {
      activeItemRef.current.scrollIntoView({ block: 'center' });
      hasAutoScrolledRef.current = true;
    }
  }, [chapters.length, filter, hasCurrentChapter]);

  function scrollToCurrent() {
    if (filter) {
      setFilter('');
      window.requestAnimationFrame(() => {
        activeItemRef.current?.scrollIntoView({
          block: 'center',
          behavior: 'smooth',
        });
      });
      return;
    }
    activeItemRef.current?.scrollIntoView({
      block: 'center',
      behavior: 'smooth',
    });
  }

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div
        className="drawer stack"
        role="dialog"
        aria-label="Table of contents"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row-between">
          <div style={{ minWidth: 0 }}>
            <div
              className="row"
              style={{ gap: 6, fontWeight: 700, fontSize: 16 }}
            >
              <List size={16} />
              <span>Contents</span>
            </div>
            <div
              className="muted"
              style={{
                fontSize: 12.5,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
              title={novelTitle}
            >
              {novelTitle}
              {total > 0
                ? ` · ${
                    loadingMore
                      ? `${chapters.length.toLocaleString()} / ${total.toLocaleString()}`
                      : total.toLocaleString()
                  } ${isMerged ? 'merged ' : ''}chapters`
                : ''}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close contents"
          >
            <X size={16} />
          </button>
        </div>

        <div className="row" style={{ gap: 6 }}>
          <div className="row" style={{ flex: 1, gap: 6 }}>
            <Search size={15} className="muted" />
            <input
              className="input"
              placeholder="Filter chapters..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          {hasCurrentChapter && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={scrollToCurrent}
              title="Scroll to current chapter"
            >
              <Crosshair size={14} />
              <span>Current</span>
            </button>
          )}
        </div>

        {loadingMore && (
          <div
            className="row muted"
            style={{ fontSize: 12, gap: 6, padding: '2px 0' }}
          >
            <Loader2 size={13} className="spin" />
            <span>
              Loading remaining chapters ({chapters.length.toLocaleString()} /{' '}
              {total.toLocaleString()})...
            </span>
          </div>
        )}

        <div className="chapter-contents-list">
          {loadingInitial ? (
            <div
              className="row muted"
              style={{ justifyContent: 'center', padding: 28, gap: 8 }}
            >
              <Loader2 size={16} className="spin" />
              <span>Loading chapters...</span>
            </div>
          ) : error ? (
            <div style={{ color: 'var(--danger)', fontSize: 13, padding: 12 }}>
              {error}
            </div>
          ) : filtered.length === 0 ? (
            <div className="muted" style={{ textAlign: 'center', padding: 24 }}>
              No chapters match &ldquo;{filter}&rdquo;.
            </div>
          ) : (
            filtered.map((ch) => {
              const isCurrent = ch.id === currentChapterId;
              return (
                <button
                  key={ch.id}
                  ref={isCurrent ? activeItemRef : undefined}
                  type="button"
                  className={`chapter-contents-item ${isCurrent ? 'is-active' : ''}`}
                  aria-current={isCurrent ? 'true' : undefined}
                  onClick={() => {
                    onClose();
                    if (!isCurrent) {
                      onSelectChapter(ch.id);
                    }
                  }}
                >
                  <span className="chapter-contents-serial">#{ch.serial}</span>
                  <span className="chapter-contents-title">{ch.title}</span>
                  <span className="chapter-contents-badges">
                    {ch.has_paraphrased && (
                      <Sparkles
                        size={13}
                        className="chapter-contents-badge-ai"
                        aria-label="AI Paraphrased"
                      />
                    )}
                    {ch.is_available && (
                      <CheckCircle2
                        size={13}
                        className="chapter-contents-badge-cached"
                        aria-label="Downloaded"
                      />
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
