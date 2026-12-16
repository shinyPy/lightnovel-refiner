import { useMemo, type MouseEvent, type RefObject } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  DownloadCloud,
  Globe,
  Loader2,
  Sparkles,
} from 'lucide-react';
import type {
  ChapterVersion,
  NextChapterPrefetchStatus,
  ReadChapterResponse,
  ReaderFont,
  ReaderWidth,
} from '@/types';
import { getLanguageLabel } from '@/utils/languages';
import { formatBrackets } from '../utils/formatBrackets';
import { formatMarkdownTraces } from '../utils/formatMarkdownTraces';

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
  isTranslating: boolean;
  activeLanguage: string | null;
  activeVersion: ChapterVersion;
  nextPrefetchStatus: NextChapterPrefetchStatus;
  fontFamily: ReaderFont;
  fontSize: number;
  lineHeight: number;
  readerWidth: ReaderWidth;
  showHighlights: boolean;
  glossaryEnabled: boolean;
  fixMissingBrackets: boolean;
  formatSystemPanels: boolean;
  proseRef: RefObject<HTMLDivElement | null>;
  onRefetch: () => void;
  onContentClick: (e: MouseEvent<HTMLElement>) => void;
  onProseSelection: () => void;
  onBackToNovel: (novelId: string) => void;
  onSwitchVersion: (version: ChapterVersion) => void;
  onNavigateChapter: (chapterId: string) => void;
}

function ReaderSkeleton() {
  return (
    <div className="reader-skeleton" aria-label="Loading chapter" aria-busy="true">
      <div className="novel-skeleton-line" style={{ width: '36%', height: 14 }} />
      <div
        className="novel-skeleton-line"
        style={{ width: '74%', height: 30, marginTop: 10, marginBottom: 28 }}
      />
      <div className="stack" style={{ gap: 14 }}>
        <div className="novel-skeleton-line" style={{ width: '100%', height: 15 }} />
        <div className="novel-skeleton-line" style={{ width: '96%', height: 15 }} />
        <div className="novel-skeleton-line" style={{ width: '88%', height: 15 }} />
        <div className="novel-skeleton-line" style={{ width: '62%', height: 15 }} />
      </div>
      <div className="stack" style={{ gap: 14, marginTop: 26 }}>
        <div className="novel-skeleton-line" style={{ width: '98%', height: 15 }} />
        <div className="novel-skeleton-line" style={{ width: '94%', height: 15 }} />
        <div className="novel-skeleton-line" style={{ width: '91%', height: 15 }} />
        <div className="novel-skeleton-line" style={{ width: '78%', height: 15 }} />
      </div>
    </div>
  );
}

export function ReaderContent({
  data,
  loading,
  error,
  isRefetching,
  isTranslating,
  activeLanguage,
  activeVersion,
  nextPrefetchStatus,
  fontFamily,
  fontSize,
  lineHeight,
  readerWidth,
  showHighlights,
  glossaryEnabled,
  fixMissingBrackets,
  formatSystemPanels,
  proseRef,
  onRefetch,
  onContentClick,
  onProseSelection,
  onBackToNovel,
  onSwitchVersion,
  onNavigateChapter,
}: ReaderContentProps) {
  const fontStack = FONT_STACKS[fontFamily];
  const readingMinutes = data?.word_count
    ? Math.max(1, Math.round(data.word_count / 230))
    : null;
  const renderedContent = useMemo(() => {
    if (!data?.content) return '';
    let html =
      activeVersion === 'paraphrased' || data.is_localized
        ? formatMarkdownTraces(data.content)
        : data.content;
    if (fixMissingBrackets || formatSystemPanels) {
      html = formatBrackets(html, {
        fixMissingBrackets,
        formatSystemPanels,
      });
    }
    return html;
  }, [data?.content, activeVersion, fixMissingBrackets, formatSystemPanels]);

  return (
    <article
      className={`reader-layout reader-width-${readerWidth}`}
      onClick={onContentClick}
    >
      {loading && !data ? (
        <ReaderSkeleton />
      ) : error ? (
        <div className="card stack" style={{ alignItems: 'flex-start' }}>
          <div style={{ color: 'var(--danger)' }}>{error}</div>
          <button
            type="button"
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
            <button
              type="button"
              className="reader-breadcrumb"
              onClick={() => onBackToNovel(data.novel.id)}
            >
              {data.novel.title}
            </button>

            <h1 className="reader-title" style={{ fontFamily: fontStack }}>
              {data.chapter.title}
            </h1>

            <div className="reader-meta-row">
              <span className="muted">
                Chapter {data.chapter.serial}
                {data.word_count
                  ? ` · ${data.word_count.toLocaleString()} words`
                  : ''}
                {readingMinutes ? ` · ~${readingMinutes} min read` : ''}
              </span>

              {activeLanguage && (
                <span
                  className={`reader-meta-pill ${data.is_localized ? 'is-active' : ''}`}
                  title={
                    data.translation_engine
                      ? `Translated via ${data.translation_engine}`
                      : undefined
                  }
                >
                  <Globe size={11} />
                  <span>
                    {getLanguageLabel(activeLanguage)}
                    {data.is_localized ? ' · AI Localized' : ''}
                  </span>
                </span>
              )}

              {data.has_paraphrased && (
                <button
                  type="button"
                  className={`reader-meta-pill ${activeVersion === 'paraphrased' ? 'is-active' : ''}`}
                  onClick={() =>
                    onSwitchVersion(
                      activeVersion === 'paraphrased' ? 'original' : 'paraphrased',
                    )
                  }
                  title="Click to switch between AI Paraphrased and Original"
                >
                  <Sparkles size={11} />
                  <span>
                    {activeVersion === 'paraphrased'
                      ? 'AI Paraphrased'
                      : activeLanguage
                        ? data.is_localized
                          ? 'AI Localized'
                          : 'Literal'
                        : 'Original'}
                  </span>
                </button>
              )}
            </div>
          </header>

          {!data.content ? (
            <div className="card stack" style={{ padding: 28, alignItems: 'center' }}>
              <div className="row">
                <Loader2 size={18} className="spin" />
                <span>
                  {isTranslating || activeLanguage
                    ? `Translating chapter into ${getLanguageLabel(activeLanguage)}...`
                    : isRefetching
                      ? 'Refetching chapter from source...'
                      : 'Fetching chapter from source...'}
                </span>
              </div>
              {!isRefetching && !activeLanguage && (
                <button type="button" className="btn btn-sm" onClick={onRefetch}>
                  <DownloadCloud size={13} />
                  Force Refetch
                </button>
              )}
            </div>
          ) : (
            <div
              ref={proseRef}
              className={`reader-prose${
                !glossaryEnabled
                  ? ' glossary-disabled'
                  : showHighlights
                    ? ''
                    : ' hide-highlights'
              }`}
              style={{
                fontFamily: fontStack,
                fontSize,
                lineHeight,
              }}
              onMouseUp={glossaryEnabled ? onProseSelection : undefined}
              dangerouslySetInnerHTML={{ __html: renderedContent }}
            />
          )}

          <nav className="reader-nav" aria-label="Chapter navigation">
            <button
              type="button"
              className="btn reader-nav-btn"
              disabled={!data.previous_id}
              onClick={() =>
                data.previous_id && onNavigateChapter(data.previous_id)
              }
            >
              <ChevronLeft size={16} />
              <span>Previous</span>
            </button>

            <button
              type="button"
              className="btn reader-nav-novel-btn"
              onClick={() => onBackToNovel(data.novel.id)}
              title={`Back to ${data.novel.title}`}
            >
              <BookOpen size={15} />
              <span className="hide-mobile">Chapters</span>
            </button>

            <button
              type="button"
              className="btn btn-primary reader-nav-btn"
              disabled={!data.next_id}
              onClick={() => data.next_id && onNavigateChapter(data.next_id)}
              title={
                nextPrefetchStatus === 'fetching'
                  ? 'Fetching next chapter in background...'
                  : nextPrefetchStatus === 'translating'
                    ? 'Translating next chapter in background...'
                    : nextPrefetchStatus === 'paraphrasing'
                      ? 'Paraphrasing next chapter in background...'
                      : nextPrefetchStatus === 'ready'
                        ? 'Next chapter is ready'
                        : undefined
              }
            >
              {nextPrefetchStatus === 'fetching' ||
              nextPrefetchStatus === 'translating' ||
              nextPrefetchStatus === 'paraphrasing' ? (
                <Loader2 size={13} className="spin reader-next-status-icon" />
              ) : nextPrefetchStatus === 'ready' ? (
                <Sparkles size={13} className="reader-next-status-icon" />
              ) : null}
              <span>Next</span>
              <ChevronRight size={16} />
            </button>
          </nav>
        </>
      ) : null}
    </article>
  );
}
