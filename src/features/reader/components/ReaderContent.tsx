import type { MouseEvent, RefObject } from 'react';
import { ChevronLeft, ChevronRight, DownloadCloud, Loader2 } from 'lucide-react';
import type { ReadChapterResponse, ReaderFont } from '@/types';

const FONT_STACKS: Record<ReaderFont, string> = {
  nunito: "'Nunito', -apple-system, BlinkMacSystemFont, sans-serif",
  roboto: "'Roboto', -apple-system, BlinkMacSystemFont, sans-serif",
  lora: "'Lora', Georgia, serif",
  lexend: "'Lexend', -apple-system, BlinkMacSystemFont, sans-serif",
  dyslexic: "'OpenDyslexic', 'Comic Sans MS', sans-serif",
};

interface ReaderContentProps {
  data: ReadChapterResponse | null;
  loading: boolean;
  error: string | null;
  isRefetching: boolean;
  fontFamily: ReaderFont;
  fontSize: number;
  lineHeight: number;
  showHighlights: boolean;
  proseRef: RefObject<HTMLDivElement | null>;
  onRefetch: () => void;
  onContentClick: (e: MouseEvent<HTMLElement>) => void;
  onProseSelection: () => void;
  onNavigateChapter: (chapterId: string) => void;
}

export function ReaderContent({
  data,
  loading,
  error,
  isRefetching,
  fontFamily,
  fontSize,
  lineHeight,
  showHighlights,
  proseRef,
  onRefetch,
  onContentClick,
  onProseSelection,
  onNavigateChapter,
}: ReaderContentProps) {
  const fontStack = FONT_STACKS[fontFamily];

  return (
    <article className="reader-layout" onClick={onContentClick}>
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
            <h1 className="reader-title" style={{ fontFamily: fontStack }}>
              {data.chapter.title}
            </h1>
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
              style={{
                fontFamily: fontStack,
                fontSize,
                lineHeight,
              }}
              onMouseUp={onProseSelection}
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
