import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  DownloadCloud,
  Languages,
  List,
  Loader2,
  RefreshCw,
  Settings,
  Sparkles,
} from 'lucide-react';
import type {
  ChapterVersion,
  ReadChapterResponse,
  ReaderFont,
  ReaderTheme,
} from '@/types';
import { DEFAULT_LINE_HEIGHT } from '@/utils/storage';

type ToolbarTab = 'read' | 'display' | 'settings' | 'more';

interface ReaderToolbarProps {
  open: boolean;
  data: ReadChapterResponse | null;
  activeVersion: ChapterVersion;
  isParaphrasing: boolean;
  isRefetching: boolean;
  showHighlights: boolean;
  glossaryCount: number;
  fontFamily: ReaderFont;
  fontSize: number;
  lineHeight: number;
  theme: ReaderTheme;
  onBackToNovel: (novelId: string) => void;
  onNavigateChapter: (chapterId: string) => void;
  onSwitchVersion: (version: ChapterVersion) => void;
  onParaphrase: (force: boolean) => void;
  onRefetch: () => void;
  onOpenAiSettings: () => void;
  onToggleHighlights: (enabled: boolean) => void;
  onOpenGlossary: () => void;
  onChangeFontFamily: (font: ReaderFont) => void;
  onUpdateFontSize: (delta: number) => void;
  onResetFontSize: () => void;
  onUpdateLineHeight: (delta: number) => void;
  onResetLineHeight: () => void;
  onChangeTheme: (theme: ReaderTheme) => void;
  onClose: () => void;
}

const FONTS: { value: ReaderFont; label: string }[] = [
  { value: 'nunito', label: 'Nunito' },
  { value: 'roboto', label: 'Roboto' },
  { value: 'lora', label: 'Lora' },
  { value: 'lexend', label: 'Lexend' },
  { value: 'dyslexic', label: 'Dyslexic' },
];

const THEMES: { value: ReaderTheme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'sepia', label: 'Sepia' },
  { value: 'dark', label: 'Dark' },
];

export function ReaderToolbar({
  open,
  data,
  activeVersion,
  isParaphrasing,
  isRefetching,
  showHighlights,
  glossaryCount,
  fontFamily,
  fontSize,
  lineHeight,
  theme,
  onBackToNovel,
  onNavigateChapter,
  onSwitchVersion,
  onParaphrase,
  onRefetch,
  onOpenAiSettings,
  onToggleHighlights,
  onOpenGlossary,
  onChangeFontFamily,
  onUpdateFontSize,
  onResetFontSize,
  onUpdateLineHeight,
  onResetLineHeight,
  onChangeTheme,
  onClose,
}: ReaderToolbarProps) {
  const [activeTab, setActiveTab] = useState<ToolbarTab>('display');

  const isDefaultLineHeight = Math.abs(lineHeight - DEFAULT_LINE_HEIGHT) < 0.01;

  return (
    <div
      className={`reader-sheet ${open ? 'is-open' : ''}`}
      aria-hidden={!open}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="reader-sheet-panel">
        {activeTab === 'display' && (
          <div className="reader-sheet-content">
            <div className="reader-sheet-section">
              <div className="reader-sheet-label">FONT</div>
              <div className="reader-seg-group" role="group" aria-label="Font family">
                {FONTS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    className={`reader-seg-btn ${fontFamily === f.value ? 'is-active' : ''}`}
                    onClick={() => onChangeFontFamily(f.value)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="reader-sheet-section">
              <div className="reader-sheet-label">FONT SIZE</div>
              <div className="reader-seg-group" role="group" aria-label="Font size">
                <button
                  type="button"
                  className="reader-seg-btn"
                  onClick={() => onUpdateFontSize(-1)}
                  aria-label="Decrease font size"
                >
                  A-
                </button>
                <button
                  type="button"
                  className="reader-seg-btn is-active"
                  onClick={onResetFontSize}
                  title="Reset font size to default"
                >
                  {fontSize}
                </button>
                <button
                  type="button"
                  className="reader-seg-btn"
                  onClick={() => onUpdateFontSize(1)}
                  aria-label="Increase font size"
                >
                  A+
                </button>
              </div>
            </div>

            <div className="reader-sheet-section">
              <div className="reader-sheet-label">LINE HEIGHT</div>
              <div className="reader-seg-group" role="group" aria-label="Line height">
                <button
                  type="button"
                  className="reader-seg-btn"
                  onClick={() => onUpdateLineHeight(-0.1)}
                  aria-label="Decrease line height"
                >
                  Height -
                </button>
                <button
                  type="button"
                  className="reader-seg-btn is-active"
                  onClick={onResetLineHeight}
                  title="Reset line height to default"
                >
                  {isDefaultLineHeight ? 'Default' : lineHeight.toFixed(1)}
                </button>
                <button
                  type="button"
                  className="reader-seg-btn"
                  onClick={() => onUpdateLineHeight(0.1)}
                  aria-label="Increase line height"
                >
                  Height +
                </button>
              </div>
            </div>

            <div className="reader-sheet-section">
              <div className="reader-sheet-label">TERM COLORS</div>
              <div className="reader-seg-group" role="group" aria-label="Term colors">
                <button
                  type="button"
                  className={`reader-seg-btn ${showHighlights ? 'is-active' : ''}`}
                  onClick={() => onToggleHighlights(true)}
                >
                  Enabled
                </button>
                <button
                  type="button"
                  className={`reader-seg-btn ${!showHighlights ? 'is-active' : ''}`}
                  onClick={() => onToggleHighlights(false)}
                >
                  Disabled
                </button>
              </div>
            </div>

            <button
              type="button"
              className="reader-sheet-full-btn"
              onClick={() => {
                onClose();
                onOpenAiSettings();
              }}
            >
              Open Advanced Config
            </button>
          </div>
        )}

        {activeTab === 'read' && (
          <div className="reader-sheet-content">
            <div className="reader-sheet-section">
              <div className="reader-sheet-label">CHAPTER</div>
              <div className="reader-seg-group">
                <button
                  type="button"
                  className="reader-seg-btn"
                  disabled={!data?.previous_id}
                  onClick={() => {
                    if (data?.previous_id) {
                      onClose();
                      onNavigateChapter(data.previous_id);
                    }
                  }}
                >
                  <ChevronLeft size={15} />
                  Prev
                </button>
                <div className="reader-seg-btn is-active is-static">
                  {data ? `Ch. ${data.chapter.serial}` : '—'}
                </div>
                <button
                  type="button"
                  className="reader-seg-btn"
                  disabled={!data?.next_id}
                  onClick={() => {
                    if (data?.next_id) {
                      onClose();
                      onNavigateChapter(data.next_id);
                    }
                  }}
                >
                  Next
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>

            <div className="reader-sheet-section">
              <div className="reader-sheet-label">VERSION</div>
              <div className="reader-seg-group" role="group" aria-label="Chapter version">
                <button
                  type="button"
                  className={`reader-seg-btn ${activeVersion === 'original' ? 'is-active' : ''}`}
                  onClick={() => onSwitchVersion('original')}
                >
                  Original
                </button>
                <button
                  type="button"
                  className={`reader-seg-btn ${activeVersion === 'paraphrased' ? 'is-active' : ''}`}
                  disabled={!data?.has_paraphrased}
                  title={
                    data?.has_paraphrased
                      ? 'View AI-paraphrased prose'
                      : 'Paraphrase this chapter first'
                  }
                  onClick={() => onSwitchVersion('paraphrased')}
                >
                  Paraphrased
                </button>
              </div>
            </div>

            <button
              type="button"
              className="reader-sheet-full-btn is-primary"
              disabled={!data?.content || isParaphrasing || isRefetching}
              onClick={() => onParaphrase(Boolean(data?.has_paraphrased))}
            >
              {isParaphrasing ? (
                <Loader2 size={15} className="spin" />
              ) : data?.has_paraphrased ? (
                <RefreshCw size={15} />
              ) : (
                <Sparkles size={15} />
              )}
              <span>
                {isParaphrasing
                  ? 'Paraphrasing...'
                  : data?.has_paraphrased
                    ? 'Regenerate Paraphrase'
                    : 'Paraphrase Chapter'}
              </span>
            </button>

            {data && (
              <button
                type="button"
                className="reader-sheet-full-btn"
                onClick={() => {
                  onClose();
                  onBackToNovel(data.novel.id);
                }}
              >
                <ArrowLeft size={15} />
                <span className="reader-sheet-ellipsis">{data.novel.title}</span>
              </button>
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="reader-sheet-content">
            <div className="reader-sheet-section">
              <div className="reader-sheet-label">THEME</div>
              <div className="reader-seg-group" role="group" aria-label="Reader theme">
                {THEMES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    className={`reader-seg-btn ${theme === t.value ? 'is-active' : ''}`}
                    onClick={() => onChangeTheme(t.value)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="reader-sheet-section">
              <div className="reader-sheet-label">GLOSSARY</div>
              <button
                type="button"
                className="reader-sheet-full-btn"
                onClick={() => {
                  onClose();
                  onOpenGlossary();
                }}
              >
                <Languages size={15} />
                <span>Manage Glossary ({glossaryCount})</span>
              </button>
            </div>

            <div className="reader-sheet-section">
              <div className="reader-sheet-label">AI EDITOR</div>
              <button
                type="button"
                className="reader-sheet-full-btn"
                onClick={() => {
                  onClose();
                  onOpenAiSettings();
                }}
              >
                <Sparkles size={15} />
                <span>AI Editor Settings</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'more' && (
          <div className="reader-sheet-content">
            {data && (
              <div className="reader-sheet-meta">
                <div className="reader-sheet-meta-title">{data.novel.title}</div>
                <div className="muted" style={{ fontSize: 12.5 }}>
                  Chapter {data.chapter.serial}
                  {data.word_count ? ` · ${data.word_count.toLocaleString()} words` : ''}
                  {data.is_paraphrased ? ' · AI Paraphrased' : ' · Original'}
                </div>
              </div>
            )}

            <button
              type="button"
              className="reader-sheet-full-btn"
              onClick={onRefetch}
              disabled={isRefetching}
            >
              {isRefetching ? (
                <Loader2 size={15} className="spin" />
              ) : (
                <DownloadCloud size={15} />
              )}
              <span>{isRefetching ? 'Refetching...' : 'Refetch Original Chapter'}</span>
            </button>

            <button
              type="button"
              className="reader-sheet-full-btn"
              onClick={() => {
                onClose();
                onOpenGlossary();
              }}
            >
              <Languages size={15} />
              <span>Open Glossary ({glossaryCount})</span>
            </button>

            {data && (
              <button
                type="button"
                className="reader-sheet-full-btn"
                onClick={() => {
                  onClose();
                  onBackToNovel(data.novel.id);
                }}
              >
                <ArrowLeft size={15} />
                <span>Back to Novel</span>
              </button>
            )}
          </div>
        )}
      </div>

      <nav className="reader-sheet-tabs" aria-label="Reader toolbar tabs">
        <button
          type="button"
          className={`reader-sheet-tab ${activeTab === 'read' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('read')}
        >
          <BookOpen size={17} />
          <span>Read</span>
        </button>

        <button
          type="button"
          className={`reader-sheet-tab ${activeTab === 'display' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('display')}
        >
          <span className="reader-tab-tt" aria-hidden="true">
            Tt
          </span>
          <span>Display</span>
        </button>

        <button
          type="button"
          className={`reader-sheet-tab ${activeTab === 'settings' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          <Settings size={17} />
          <span>Settings</span>
        </button>

        <button
          type="button"
          className={`reader-sheet-tab ${activeTab === 'more' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('more')}
        >
          <List size={17} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
