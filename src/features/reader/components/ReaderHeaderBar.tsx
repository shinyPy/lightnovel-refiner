import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Globe,
  Languages,
  Loader2,
  Sparkles,
} from 'lucide-react';
import type { ChapterVersion, ReadChapterResponse } from '@/types';
import { getLanguageLabel, getLanguageShort } from '@/utils/languages';

interface ReaderHeaderBarProps {
  visible: boolean;
  progress: number;
  toolbarOpen: boolean;
  data: ReadChapterResponse | null;
  activeLanguage: string | null;
  toggleTargetLanguage: string;
  activeVersion: ChapterVersion;
  isTranslating: boolean;
  isParaphrasing: boolean;
  isRefetching: boolean;
  glossaryCount: number;
  onBackToNovel: (novelId: string) => void;
  onNavigateChapter: (chapterId: string) => void;
  onSwitchVersion: (version: ChapterVersion) => void;
  onToggleLanguage: () => void;
  onParaphrase: (force: boolean) => void;
  onOpenGlossary: () => void;
  onToggleToolbar: () => void;
}

export function ReaderHeaderBar({
  visible,
  progress,
  toolbarOpen,
  data,
  activeLanguage,
  toggleTargetLanguage,
  activeVersion,
  isTranslating,
  isParaphrasing,
  isRefetching,
  glossaryCount,
  onBackToNovel,
  onNavigateChapter,
  onSwitchVersion,
  onToggleLanguage,
  onParaphrase,
  onOpenGlossary,
  onToggleToolbar,
}: ReaderHeaderBarProps) {
  const nextVersion: ChapterVersion =
    activeVersion === 'paraphrased' ? 'original' : 'paraphrased';
  const isOnePassLocalized = Boolean(
    activeLanguage && data?.is_localized && !data?.has_paraphrased,
  );

  return (
    <div
      className={`reader-topbar ${visible || toolbarOpen ? 'is-visible' : 'is-hidden'}`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="reader-topbar-inner">
        <div className="reader-topbar-left">
          {data && (
            <button
              type="button"
              className="reader-icon-btn"
              onClick={() => onBackToNovel(data.novel.id)}
              title={`Back to ${data.novel.title}`}
              aria-label={`Back to ${data.novel.title}`}
            >
              <ArrowLeft size={16} />
              <span className="reader-topbar-novel hide-mobile">
                {data.novel.title}
              </span>
            </button>
          )}

          {data && (
            <div className="reader-topbar-chapter" title={data.chapter.title}>
              <span className="reader-topbar-serial">Ch. {data.chapter.serial}</span>
              <span className="reader-topbar-sep hide-mobile">/</span>
              <span className="reader-topbar-title hide-mobile">
                {data.chapter.title}
              </span>
            </div>
          )}
        </div>

        <div className="reader-topbar-right">
          {data && (
            <div className="reader-topbar-nav hide-mobile">
              <button
                type="button"
                className="reader-icon-btn"
                disabled={!data.previous_id}
                onClick={() =>
                  data.previous_id && onNavigateChapter(data.previous_id)
                }
                title="Previous chapter (←)"
                aria-label="Previous chapter"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="reader-icon-btn"
                disabled={!data.next_id}
                onClick={() => data.next_id && onNavigateChapter(data.next_id)}
                title="Next chapter (→)"
                aria-label="Next chapter"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}

          {data && (
            <button
              type="button"
              className={`reader-pill-btn ${activeLanguage ? 'is-active' : ''}`}
              disabled={isTranslating || isRefetching}
              onClick={onToggleLanguage}
              title={
                activeLanguage
                  ? `Viewing ${getLanguageLabel(activeLanguage)}${data.is_localized ? ' (AI Localized)' : ''} — click to switch to Original`
                  : `Viewing Original — click to switch to ${getLanguageLabel(toggleTargetLanguage)}`
              }
            >
              {isTranslating ? (
                <Loader2 size={13} className="spin" />
              ) : (
                <Globe size={13} />
              )}
              <span>
                {isTranslating
                  ? 'Translating...'
                  : isOnePassLocalized
                    ? `${getLanguageShort(activeLanguage)} · AI`
                    : getLanguageShort(activeLanguage)}
              </span>
            </button>
          )}

          {data?.has_paraphrased ? (
            <button
              type="button"
              className={`reader-pill-btn ${activeVersion === 'paraphrased' ? 'is-active' : ''}`}
              onClick={() => onSwitchVersion(nextVersion)}
              title={
                activeVersion === 'paraphrased'
                  ? 'Viewing AI Paraphrased — click for Original (V)'
                  : 'Viewing Original — click for AI Paraphrased (V)'
              }
            >
              <Sparkles size={13} />
              <span>{activeVersion === 'paraphrased' ? 'AI' : 'Orig'}</span>
            </button>
          ) : data?.content ? (
            <button
              type="button"
              className="reader-pill-btn"
              disabled={isParaphrasing || isTranslating || isRefetching}
              onClick={() => onParaphrase(false)}
              title={
                isOnePassLocalized
                  ? 'Run an additional AI paraphrase pass on this translation'
                  : 'Paraphrase this chapter with AI'
              }
            >
              {isParaphrasing ? (
                <Loader2 size={13} className="spin" />
              ) : (
                <Sparkles size={13} />
              )}
              <span className="hide-mobile">
                {isParaphrasing ? 'Working...' : 'Paraphrase'}
              </span>
            </button>
          ) : null}

          <button
            type="button"
            className="reader-icon-btn"
            onClick={onOpenGlossary}
            title="Manage Glossary (G)"
            aria-label={`Manage Glossary (${glossaryCount} terms)`}
          >
            <Languages size={16} />
            {glossaryCount > 0 && (
              <span className="reader-badge">{glossaryCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`reader-icon-btn reader-aa-btn ${toolbarOpen ? 'is-active' : ''}`}
            onClick={onToggleToolbar}
            title="Reader Settings (S)"
            aria-label="Reader Settings"
            aria-expanded={toolbarOpen}
          >
            <span className="reader-aa-label" aria-hidden="true">
              Aa
            </span>
          </button>
        </div>
      </div>

      <div
        className="reader-progress-track"
        role="progressbar"
        aria-label="Reading progress"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="reader-progress-fill"
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
    </div>
  );
}
