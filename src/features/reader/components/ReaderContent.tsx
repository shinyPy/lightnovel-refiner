import type { MouseEvent, RefObject } from 'react';
import { ChevronLeft, ChevronRight, DownloadCloud, Loader2 } from 'lucide-react';
import type { ReadChapterResponse } from '@/types';

interface ReaderContentProps {
  data: ReadChapterResponse | null;
  loading: boolean;
  error: string | null;
  isRefetching: boolean;
  fontSize: number;
  showHighlights: boolean;
  proseRef: RefObject<HTMLDivElement | null>;
  onRefetch: () => void;
  onProseClick: (e: MouseEvent<HTMLDivElement>) => void;
  onProseSelection: () => void;
  onNavigateChapter: (chapterId: string) => void;
}

export function ReaderContent({
  data,
  loading,
  error,
  isRefetching,
  fontSize,
  showHighlights,
  proseRef,
  onRefetch,
  onProseClick,
  onProseSelection,
  onNavigateChapter,
}: ReaderContentProps) {
  return (
    <article className="reader-layout">
      {loading && !data ? (
        <div className="muted" style={{ padding: 60, textAlign: 'center' }}>
          Loading chapter...
        </div>
      ) : error ? (
        <div className="card stack" style={{ alignItems: 'flex-start' }}>
          <div style={{ color: 'var(--danger)' }}>{error}</div>
          <button
            className="btn btn-primary btn-sm"
            onClick={onRefetch}
            disabled={isRefetching}
          >
            {isRefetching ? (
              <Loader2 size={13} className="spin" />
            ) : (
              <DownloadCloud size={13} />
            )}
            {isRefetching ? 'Refetching...' : 'Refetch Chapter'}
          </button>
        </div>
      ) : data ? (
        <>
          <header className="reader-header">
            <div className="muted" style={{ marginBottom: 6 }}>
              Chapter {data.chapter.serial}
              {data.word_count ? ` · ${data.word_count.toLocaleString()} words` : ''}
              {data.is_paraphrased ? ' · AI Paraphrased' : ''}
            </div>
            <h1 className="reader-title">{data.chapter.title}</h1>
          </header>

          {!data.content ? (
            <div className="card stack" style={{ padding: 28, alignItems: 'center' }}>
              <div className="row">
                <Loader2 size={18} className="spin" />
                <span>
                  {isRefetching
                    ? 'Refetching chapter from source...'
                    : 'Fetching chapter from source...'}
                </span>
              </div>
              {!isRefetching && (
                <button className="btn btn-sm" onClick={onRefetch}>
                  <DownloadCloud size={13} />
                  Force Refetch
                </button>
              )}
            </div>
          ) : (
            <div
              ref={proseRef}
              className={`reader-prose ${showHighlights ? '' : 'hide-highlights'}`}
              style={{ fontSize }}
              onClick={onProseClick}
              onMouseUp={onProseSelection}
              onTouchEnd={() => setTimeout(onProseSelection, 80)}
              dangerouslySetInnerHTML={{ __html: data.content }}
            />
          )}

          <nav className="reader-nav">
            <button
              className="btn"
              disabled={!data.previous_id}
              onClick={() => data.previous_id && onNavigateChapter(data.previous_id)}
            >
              <ChevronLeft size={15} />
              Previous
            </button>
            <button
              className="btn btn-primary"
              disabled={!data.next_id}
              onClick={() => data.next_id && onNavigateChapter(data.next_id)}
            >
              Next
              <ChevronRight size={15} />
            </button>
          </nav>
        </>
      ) : null}
    </article>
  );
}
