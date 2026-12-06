import {
  ArrowLeft,
  DownloadCloud,
  Eye,
  EyeOff,
  Languages,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { ChapterVersion, ReadChapterResponse, ReaderTheme } from '@/types';

interface ReaderToolbarProps {
  data: ReadChapterResponse | null;
  activeVersion: ChapterVersion;
  isParaphrasing: boolean;
  isRefetching: boolean;
  mobileToolsOpen: boolean;
  showHighlights: boolean;
  glossaryCount: number;
  fontSize: number;
  theme: ReaderTheme;
  onBackToNovel: (novelId: string) => void;
  onSwitchVersion: (version: ChapterVersion) => void;
  onParaphrase: (force: boolean) => void;
  onToggleMobileTools: () => void;
  onRefetch: () => void;
  onOpenAiSettings: () => void;
  onToggleHighlights: () => void;
  onOpenGlossary: () => void;
  onUpdateFontSize: (delta: number) => void;
  onChangeTheme: (theme: ReaderTheme) => void;
}

const THEMES: ReaderTheme[] = ['light', 'sepia', 'dark'];

export function ReaderToolbar({
  data,
  activeVersion,
  isParaphrasing,
  isRefetching,
  mobileToolsOpen,
  showHighlights,
  glossaryCount,
  fontSize,
  theme,
  onBackToNovel,
  onSwitchVersion,
  onParaphrase,
  onToggleMobileTools,
  onRefetch,
  onOpenAiSettings,
  onToggleHighlights,
  onOpenGlossary,
  onUpdateFontSize,
  onChangeTheme,
}: ReaderToolbarProps) {
  return (
    <div className="reader-toolbar">
      <div className="reader-toolbar-main">
        <div className="row" style={{ minWidth: 0, flex: '0 1 auto' }}>
          {data && (
            <button
              className="btn btn-sm"
              onClick={() => onBackToNovel(data.novel.id)}
            >
              <ArrowLeft size={14} />
              <span className="reader-novel-title">{data.novel.title}</span>
            </button>
          )}
        </div>

        <div className="row reader-primary-actions">
          <SegmentedControl<ChapterVersion>
            value={activeVersion}
            onChange={onSwitchVersion}
            ariaLabel="Chapter version"
            options={[
              { value: 'original', label: 'Original' },
              {
                value: 'paraphrased',
                label: 'Paraphrased',
                disabled: !data?.has_paraphrased,
                title: data?.has_paraphrased
                  ? 'View AI-paraphrased prose'
                  : 'Paraphrase this chapter first',
              },
            ]}
          />

          <button
            className="btn btn-sm btn-primary"
            onClick={() => onParaphrase(Boolean(data?.has_paraphrased))}
            disabled={!data?.content || isParaphrasing || isRefetching}
            title={
              data?.has_paraphrased
                ? 'Regenerate paraphrased prose with current AI settings & glossary'
                : 'Paraphrase this chapter into smooth light novel prose'
            }
          >
            {isParaphrasing ? (
              <Loader2 size={13} className="spin" />
            ) : data?.has_paraphrased ? (
              <RefreshCw size={13} />
            ) : (
              <Sparkles size={13} />
            )}
            <span className="btn-label-sm">
              {isParaphrasing
                ? 'Paraphrasing...'
                : data?.has_paraphrased
                  ? 'Regenerate'
                  : 'Paraphrase'}
            </span>
          </button>

          <button
            className={`btn btn-sm reader-mobile-toggle ${mobileToolsOpen ? 'btn-primary' : ''}`}
            onClick={onToggleMobileTools}
            aria-label="Toggle reader tools"
            aria-expanded={mobileToolsOpen}
          >
            <SlidersHorizontal size={14} />
            <span>Tools</span>
          </button>
        </div>
      </div>

      <div className={`reader-toolbar-secondary ${mobileToolsOpen ? 'is-open' : ''}`}>
        <button
          className="btn btn-sm"
          onClick={onRefetch}
          disabled={isRefetching}
          title="Re-download original chapter from source"
        >
          {isRefetching ? (
            <Loader2 size={13} className="spin" />
          ) : (
            <DownloadCloud size={13} />
          )}
          {isRefetching ? 'Refetching...' : 'Refetch'}
        </button>

        <button
          className="btn btn-sm"
          onClick={onOpenAiSettings}
          title="AI Editor Settings"
        >
          <Settings size={13} />
          <span className="show-mobile-inline">AI Settings</span>
        </button>

        <button
          className="btn btn-sm"
          onClick={onToggleHighlights}
          title="Toggle glossary term highlights"
        >
          {showHighlights ? <Eye size={13} /> : <EyeOff size={13} />}
          Terms
        </button>

        <button
          className="btn btn-sm"
          onClick={onOpenGlossary}
          title="Open full glossary"
        >
          <Languages size={13} />
          Glossary ({glossaryCount})
        </button>

        <div className="row" style={{ gap: 2 }}>
          <button
            className="btn btn-sm"
            onClick={() => onUpdateFontSize(-1)}
            aria-label="Decrease font size"
          >
            <Minus size={13} />
          </button>
          <span className="muted" style={{ fontSize: 12, padding: '0 4px' }}>
            {fontSize}px
          </span>
          <button
            className="btn btn-sm"
            onClick={() => onUpdateFontSize(1)}
            aria-label="Increase font size"
          >
            <Plus size={13} />
          </button>
        </div>

        <div className="row" style={{ gap: 4 }}>
          {THEMES.map((t) => (
            <button
              key={t}
              className={`btn btn-sm ${theme === t ? 'btn-primary' : ''}`}
              onClick={() => onChangeTheme(t)}
            >
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
