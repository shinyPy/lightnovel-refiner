import { Check, CheckCircle2, Copy, Download, Loader2, Sparkles } from 'lucide-react';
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
  onOpenChapter,
  copyingChapterId,
  copiedChapterId,
  onCopyChapter,
}: ChapterListCardProps) {
  const isFetching = Boolean(
    startingBatchFetch || (fetchChaptersJob && !fetchChaptersJob.is_done),
  );

  return (
    <div className="card stack">
      <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div style={{ fontWeight: 600, fontSize: 15 }}>
          Chapters ({chapterTotal})
        </div>
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          <ChapterRangeInputs
            from={fetchFrom}
            to={fetchTo}
            max={chapterTotal}
            compact
            onChangeFrom={onFetchFromChange}
            onChangeTo={onFetchToChange}
          />
          <button
            className="btn btn-sm btn-primary"
            onClick={onFetchRange}
            disabled={isFetching}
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
      </div>

      <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
        <span className="muted" style={{ fontSize: 12.5 }}>
          Showing {chapterTotal === 0 ? 0 : offset + 1}–
          {Math.min(offset + NOVEL_CHAPTER_PAGE_SIZE, chapterTotal)} of {chapterTotal}
        </span>
        <div className="row">
          <button
            className="btn btn-sm"
            disabled={offset === 0}
            onClick={onPrevPage}
          >
            Previous
          </button>
          <button
            className="btn btn-sm"
            disabled={offset + NOVEL_CHAPTER_PAGE_SIZE >= chapterTotal}
            onClick={onNextPage}
          >
            Next
          </button>
        </div>
      </div>

      <div className="stack" style={{ gap: 2 }}>
        {chapters.map((ch) => (
          <div
            key={ch.id}
            className="chapter-row"
            onClick={() => onOpenChapter(ch.id)}
          >
            <div className="row" style={{ minWidth: 0 }}>
              <span className="muted" style={{ minWidth: 44, fontSize: 12.5 }}>
                #{ch.serial}
              </span>
              <span
                style={{
                  fontWeight: 500,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {ch.title}
              </span>
            </div>
            <div className="row" style={{ gap: 6 }}>
              {ch.has_paraphrased && (
                <span className="pill" style={{ color: 'var(--accent)' }}>
                  <Sparkles size={11} /> Paraphrased
                </span>
              )}
              {ch.is_available ? (
                <span className="pill" style={{ color: 'var(--success)' }}>
                  <CheckCircle2 size={12} /> Ready
                </span>
              ) : (
                <span className="pill">Auto-fetch on read</span>
              )}
              <button
                className="btn btn-sm"
                style={{ padding: '4px 8px' }}
                disabled={!ch.is_available || copyingChapterId !== null}
                title={
                  ch.is_available
                    ? 'Copy chapter as formatted RTF / rich text'
                    : 'Download chapter first to copy'
                }
                onClick={(e) => {
                  e.stopPropagation();
                  onCopyChapter(ch);
                }}
              >
                {copyingChapterId === ch.id ? (
                  <Loader2 size={12} className="spin" />
                ) : copiedChapterId === ch.id ? (
                  <Check size={12} style={{ color: 'var(--success)' }} />
                ) : (
                  <Copy size={12} />
                )}
                {copiedChapterId === ch.id ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
