import { useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Download,
  Globe,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { ChapterRangeInputs } from '@/components/ui/ChapterRangeInputs';
import type { Chapter, Job } from '@/types';
import { NOVEL_CHAPTER_PAGE_SIZE } from '../hooks/useNovelDetail';

interface ChapterListCardProps {
  chapters: Chapter[];
  chapterTotal: number;
  offset: number;
  fetchFrom: number;
  fetchTo: number;
  fetchChaptersJob: Job | null;
  startingBatchFetch: boolean;
  onFetchFromChange: (from: number) => void;
  onFetchToChange: (to: number) => void;
  onFetchRange: () => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onJumpToOffset: (nextOffset: number) => void;
  onOpenChapter: (chapterId: string) => void;
  copyingChapterId: string | null;
  copiedChapterId: string | null;
  onCopyChapter: (chapter: Chapter) => void;
}

export function ChapterListCard({
  chapters,
  chapterTotal,
  offset,
  fetchFrom,
  fetchTo,
  fetchChaptersJob,
  startingBatchFetch,
  onFetchFromChange,
  onFetchToChange,
  onFetchRange,
  onPrevPage,
  onNextPage,
  onJumpToOffset,
  onOpenChapter,
  copyingChapterId,
  copiedChapterId,
  onCopyChapter,
}: ChapterListCardProps) {
  const [batchOpen, setBatchOpen] = useState(false);
  const [jumpInput, setJumpInput] = useState('');

  const isFetching = Boolean(
    startingBatchFetch || (fetchChaptersJob && !fetchChaptersJob.is_done),
  );
  const showBatchPanel = batchOpen || isFetching;

  const currentPage = Math.floor(offset / NOVEL_CHAPTER_PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(chapterTotal / NOVEL_CHAPTER_PAGE_SIZE));
  const hasMultiplePages = chapterTotal > NOVEL_CHAPTER_PAGE_SIZE;

  const fetchProgress =
    fetchChaptersJob && !fetchChaptersJob.is_done && fetchChaptersJob.total > 0
      ? Math.min(100, Math.round((fetchChaptersJob.done / fetchChaptersJob.total) * 100))
      : null;

  function applyPreset(from: number, to: number) {
    const safeFrom = Math.max(1, Math.min(from, Math.max(1, chapterTotal)));
    const safeTo = Math.max(safeFrom, Math.min(to, Math.max(1, chapterTotal)));
    onFetchFromChange(safeFrom);
    onFetchToChange(safeTo);
  }

  function handleJumpSubmit(e: FormEvent) {
    e.preventDefault();
    const target = Number(jumpInput);
    if (!Number.isFinite(target) || target < 1 || chapterTotal === 0) return;
    const clamped = Math.min(Math.floor(target), chapterTotal);
    const nextOffset =
      Math.floor((clamped - 1) / NOVEL_CHAPTER_PAGE_SIZE) * NOVEL_CHAPTER_PAGE_SIZE;
    onJumpToOffset(nextOffset);
    setJumpInput('');
  }

  function handleRowKeyDown(e: KeyboardEvent<HTMLDivElement>, chapterId: string) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpenChapter(chapterId);
    }
  }

  const pageStart = chapterTotal === 0 ? 0 : offset + 1;
  const pageEnd = Math.min(offset + NOVEL_CHAPTER_PAGE_SIZE, chapterTotal);

  const paginationControls = (showJump: boolean) => (
    <div className="novel-pagination">
      <div className="novel-pagination-info muted">
        <span>
          {pageStart}–{pageEnd} of {chapterTotal.toLocaleString()}
        </span>
        {hasMultiplePages && (
          <span className="novel-pagination-page">
            Page {currentPage}/{totalPages}
          </span>
        )}
      </div>

      <div className="novel-pagination-actions">
        {showJump && hasMultiplePages && (
          <form className="novel-jump-form" onSubmit={handleJumpSubmit}>
            <input
              className="input novel-jump-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={chapterTotal}
              placeholder="Go to #"
              aria-label="Jump to chapter number"
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-sm"
              disabled={!jumpInput.trim()}
            >
              Go
            </button>
          </form>
        )}
        <div className="row" style={{ gap: 6 }}>
          <button
            type="button"
            className="btn btn-sm"
            disabled={offset === 0}
            onClick={onPrevPage}
            aria-label="Previous page"
          >
            <ChevronLeft size={14} />
            <span className="hide-mobile">Prev</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            disabled={offset + NOVEL_CHAPTER_PAGE_SIZE >= chapterTotal}
            onClick={onNextPage}
            aria-label="Next page"
          >
            <span className="hide-mobile">Next</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <section className="card stack novel-list-card" aria-label="Raw Chapters">
      <div className="novel-card-header">
        <div className="row" style={{ gap: 8 }}>
          <h2 className="novel-section-title">
            Chapters ({chapterTotal.toLocaleString()})
          </h2>
        </div>

        <button
          type="button"
          className={`btn btn-sm${showBatchPanel ? ' is-active-toggle' : ''}`}
          onClick={() => setBatchOpen((v) => !v)}
          aria-expanded={showBatchPanel}
        >
          {isFetching ? (
            <Loader2 size={13} className="spin" />
          ) : (
            <Download size={13} />
          )}
          <span>Batch Fetch</span>
          {showBatchPanel ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
      </div>

      {showBatchPanel && (
        <div className="novel-tool-panel">
          <div className="novel-tool-presets">
            <span className="muted" style={{ fontSize: 12 }}>
              Quick range:
            </span>
            <button
              type="button"
              className="pill novel-preset-btn"
              onClick={() => applyPreset(pageStart || 1, (pageStart || 1) + 9)}
              disabled={isFetching || chapterTotal === 0}
            >
              10 ch
            </button>
            <button
              type="button"
              className="pill novel-preset-btn"
              onClick={() => applyPreset(pageStart || 1, (pageStart || 1) + 24)}
              disabled={isFetching || chapterTotal === 0}
            >
              25 ch
            </button>
            <button
              type="button"
              className="pill novel-preset-btn"
              onClick={() => applyPreset(pageStart || 1, pageEnd || chapterTotal)}
              disabled={isFetching || chapterTotal === 0}
            >
              This page
            </button>
          </div>

          <div className="novel-tool-controls">
            <ChapterRangeInputs
              from={fetchFrom}
              to={fetchTo}
              max={chapterTotal}
              compact
              onChangeFrom={onFetchFromChange}
              onChangeTo={onFetchToChange}
            />
            <button
              type="button"
              className="btn btn-sm btn-primary novel-tool-submit"
              onClick={onFetchRange}
              disabled={isFetching || chapterTotal === 0}
            >
              {isFetching ? (
                <Loader2 size={13} className="spin" />
              ) : (
                <Download size={13} />
              )}
              {fetchChaptersJob && !fetchChaptersJob.is_done
                ? `Fetching (${fetchChaptersJob.done}/${fetchChaptersJob.total || '?'})`
                : 'Fetch Range'}
            </button>
          </div>

          {isFetching && (
            <div className="novel-progress-box" role="status" aria-live="polite">
              <div className="row-between" style={{ fontSize: 12 }}>
                <span>Downloading chapters...</span>
                {fetchChaptersJob && fetchChaptersJob.total > 0 && (
                  <span className="muted">
                    {fetchChaptersJob.done} / {fetchChaptersJob.total}
                  </span>
                )}
              </div>
              <div className="novel-progress-track">
                <div
                  className={`novel-progress-fill${
                    fetchProgress === null ? ' is-indeterminate' : ''
                  }`}
                  style={
                    fetchProgress !== null ? { width: `${fetchProgress}%` } : undefined
                  }
                />
              </div>
            </div>
          )}
        </div>
      )}

      {chapterTotal > 0 && paginationControls(true)}

      {chapters.length === 0 ? (
        <div className="muted novel-empty-state">
          No chapters available for this novel yet.
        </div>
      ) : (
        <div className="chapter-list">
          {chapters.map((ch) => (
            <div
              key={ch.id}
              className="chapter-row"
              role="button"
              tabIndex={0}
              onClick={() => onOpenChapter(ch.id)}
              onKeyDown={(e) => handleRowKeyDown(e, ch.id)}
            >
              <div className="chapter-row-main">
                <span className="chapter-serial muted">#{ch.serial}</span>
                <span className="chapter-title">{ch.title}</span>
              </div>

              <div className="chapter-row-meta">
                <div className="chapter-row-badges">
                  {ch.has_translated_paraphrased ? (
                    <span
                      className="pill chapter-pill-accent"
                      title={
                        ch.translated_languages?.length
                          ? `Translated & Paraphrased (${ch.translated_languages
                              .map((l) => l.toUpperCase())
                              .join(', ')})`
                          : 'Translated & Paraphrased'
                      }
                    >
                      <Sparkles size={11} />
                      <span>
                        Transphrased
                        {ch.translated_languages?.length
                          ? ` (${ch.translated_languages.map((l) => l.toUpperCase()).join(', ')})`
                          : ''}
                      </span>
                    </span>
                  ) : ch.translated_languages && ch.translated_languages.length > 0 ? (
                    <span
                      className="pill chapter-pill-accent"
                      title={`Translated (${ch.translated_languages
                        .map((l) => l.toUpperCase())
                        .join(', ')})`}
                    >
                      <Globe size={11} />
                      <span>
                        Translated ({ch.translated_languages.map((l) => l.toUpperCase()).join(', ')})
                      </span>
                    </span>
                  ) : null}
                  {ch.has_paraphrased && !ch.has_translated_paraphrased && (
                    <span className="pill chapter-pill-accent">
                      <Sparkles size={11} />
                      <span>Paraphrased</span>
                    </span>
                  )}
                  {ch.is_available ? (
                    <span className="pill chapter-pill-success">
                      <CheckCircle2 size={11} />
                      <span>Ready</span>
                    </span>
                  ) : (
                    <span className="pill">Auto-fetch</span>
                  )}
                </div>

                <button
                  type="button"
                  className="btn btn-sm chapter-copy-btn"
                  disabled={!ch.is_available || copyingChapterId !== null}
                  title={
                    !ch.is_available
                      ? 'Download chapter first to copy'
                      : ch.has_translated_paraphrased
                        ? 'Copy transphrased chapter as formatted RTF / rich text'
                        : ch.translated_languages?.length
                          ? 'Copy translated chapter as formatted RTF / rich text'
                          : ch.has_paraphrased
                            ? 'Copy paraphrased chapter as formatted RTF / rich text'
                            : 'Copy chapter as formatted RTF / rich text'
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    onCopyChapter(ch);
                  }}
                >
                  {copyingChapterId === ch.id ? (
                    <Loader2 size={13} className="spin" />
                  ) : copiedChapterId === ch.id ? (
                    <Check size={13} style={{ color: 'var(--success)' }} />
                  ) : (
                    <Copy size={13} />
                  )}
                  <span>{copiedChapterId === ch.id ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {hasMultiplePages && paginationControls(false)}
    </section>
  );
}
