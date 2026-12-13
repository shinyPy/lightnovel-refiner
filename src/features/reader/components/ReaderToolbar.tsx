import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  DownloadCloud,
  Languages,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  ChapterVersion,
  ReadChapterResponse,
  ReaderFont,
  ReaderTheme,
  ReaderWidth,
} from '@/types';
import { DEFAULT_FONT_SIZE, DEFAULT_LINE_HEIGHT } from '@/utils/storage';

type ToolbarTab = 'display' | 'chapter';

interface ReaderToolbarProps {
  open: boolean;
  isMerged?: boolean;
  data: ReadChapterResponse | null;
  activeVersion: ChapterVersion;
  isParaphrasing: boolean;
  isRefetching: boolean;
  showHighlights: boolean;
  autoPrepareNext: boolean;
  glossaryCount: number;
  fontFamily: ReaderFont;
  fontSize: number;
  lineHeight: number;
  readerWidth: ReaderWidth;
  theme: ReaderTheme;
  onBackToNovel: (novelId: string) => void;
  onNavigateChapter: (chapterId: string) => void;
  onSwitchVersion: (version: ChapterVersion) => void;
  onParaphrase: (force: boolean) => void;
  onRefetch: () => void;
  onOpenAiSettings: () => void;
  onToggleHighlights: (enabled: boolean) => void;
  onToggleAutoPrepareNext: (enabled: boolean) => void;
  onOpenGlossary: () => void;
  onChangeFontFamily: (font: ReaderFont) => void;
  onUpdateFontSize: (delta: number) => void;
  onResetFontSize: () => void;
  onUpdateLineHeight: (delta: number) => void;
  onResetLineHeight: () => void;
  onChangeReaderWidth: (width: ReaderWidth) => void;
  onChangeTheme: (theme: ReaderTheme) => void;
  onClose: () => void;
}

const FONTS: { value: ReaderFont; label: string; stack: string }[] = [
  { value: 'nunito', label: 'Nunito', stack: "'Nunito', sans-serif" },
  { value: 'roboto', label: 'Roboto', stack: "'Roboto', sans-serif" },
  { value: 'lora', label: 'Lora', stack: "'Lora', Georgia, serif" },
  { value: 'lexend', label: 'Lexend', stack: "'Lexend', sans-serif" },
  {
    value: 'dyslexic',
    label: 'Dyslexic',
    stack: "'OpenDyslexic', 'Comic Sans MS', sans-serif",
  },
];

const THEMES: { value: ReaderTheme; label: string; swatch: string; border: string }[] = [
  { value: 'light', label: 'Light', swatch: '#f8f7f4', border: '#d8d4c8' },
  { value: 'sepia', label: 'Sepia', swatch: '#f4ecd8', border: '#d4c39b' },
  { value: 'dark', label: 'Dark', swatch: '#17191e', border: '#3a3f4b' },
];

const WIDTHS: { value: ReaderWidth; label: string }[] = [
  { value: 'narrow', label: 'Narrow' },
  { value: 'medium', label: 'Medium' },
  { value: 'wide', label: 'Wide' },
];

export function ReaderToolbar({
  open,
  isMerged = false,
  data,
  activeVersion,
  isParaphrasing,
  isRefetching,
  showHighlights,
  autoPrepareNext,
  glossaryCount,
  fontFamily,
  fontSize,
  lineHeight,
  readerWidth,
  theme,
  onBackToNovel,
  onNavigateChapter,
  onSwitchVersion,
  onParaphrase,
  onRefetch,
  onOpenAiSettings,
  onToggleHighlights,
  onToggleAutoPrepareNext,
  onOpenGlossary,
  onChangeFontFamily,
  onUpdateFontSize,
  onResetFontSize,
  onUpdateLineHeight,
  onResetLineHeight,
  onChangeReaderWidth,
  onChangeTheme,
  onClose,
}: ReaderToolbarProps) {
  const [activeTab, setActiveTab] = useState<ToolbarTab>('display');
  const sheetRef = useRef<HTMLDivElement>(null);

  const isDefaultFontSize = fontSize === DEFAULT_FONT_SIZE;
  const isDefaultLineHeight = Math.abs(lineHeight - DEFAULT_LINE_HEIGHT) < 0.01;

  // Close when clicking outside the sheet on desktop (excluding the Aa toggle button)
  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (sheetRef.current?.contains(target)) return;
      if (target.closest('.reader-aa-btn')) return;
      onClose();
    }

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [open, onClose]);

  return (
    <>
      {open && (
        <div
          className="reader-sheet-backdrop"
          aria-hidden="true"
          onClick={onClose}
        />
      )}

      <div
        ref={sheetRef}
        className={`reader-sheet ${open ? 'is-open' : ''}`}
        role="dialog"
        aria-label="Reader settings"
        aria-hidden={!open}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="reader-sheet-handle" aria-hidden="true">
          <span />
        </div>

        <div className="reader-sheet-header">
          <div className="reader-sheet-tabbar" role="tablist" aria-label="Reader settings sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'display'}
              className={`reader-sheet-tabbtn ${activeTab === 'display' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('display')}
            >
              <span className="reader-tab-tt" aria-hidden="true">
                Aa
              </span>
              <span>Display</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chapter'}
              className={`reader-sheet-tabbtn ${activeTab === 'chapter' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('chapter')}
            >
              <BookOpen size={15} />
              <span>Chapter & AI</span>
            </button>
          </div>

          <button
            type="button"
            className="reader-icon-btn"
            onClick={onClose}
            aria-label="Close reader settings"
            title="Close (Esc)"
          >
            <X size={16} />
          </button>
        </div>

        <div className="reader-sheet-panel">
          {activeTab === 'display' && (
            <div className="reader-sheet-content">
              <div className="reader-sheet-section">
                <div className="reader-sheet-label">Theme</div>
                <div className="reader-seg-group" role="group" aria-label="Reader theme">
                  {THEMES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      className={`reader-seg-btn ${theme === t.value ? 'is-active' : ''}`}
                      onClick={() => onChangeTheme(t.value)}
                    >
                      <span
                        className="reader-theme-swatch"
                        style={{
                          background: t.swatch,
                          borderColor: t.border,
                        }}
                        aria-hidden="true"
                      />
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="reader-sheet-section">
                <div className="reader-sheet-label">Font</div>
                <div className="reader-font-grid" role="group" aria-label="Font family">
                  {FONTS.map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      className={`reader-font-chip ${fontFamily === f.value ? 'is-active' : ''}`}
                      style={{ fontFamily: f.stack }}
                      onClick={() => onChangeFontFamily(f.value)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="reader-sheet-grid-2">
                <div className="reader-sheet-section">
                  <div className="reader-sheet-label">Size</div>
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
                      className={`reader-seg-btn ${isDefaultFontSize ? '' : 'is-active'}`}
                      onClick={onResetFontSize}
                      title="Click to reset font size"
                    >
                      {fontSize}px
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
                  <div className="reader-sheet-label">Line Height</div>
                  <div className="reader-seg-group" role="group" aria-label="Line height">
                    <button
                      type="button"
                      className="reader-seg-btn"
                      onClick={() => onUpdateLineHeight(-0.1)}
                      aria-label="Decrease line height"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      className={`reader-seg-btn ${isDefaultLineHeight ? '' : 'is-active'}`}
                      onClick={onResetLineHeight}
                      title="Click to reset line height"
                    >
                      {lineHeight.toFixed(1)}
                    </button>
                    <button
                      type="button"
                      className="reader-seg-btn"
                      onClick={() => onUpdateLineHeight(0.1)}
                      aria-label="Increase line height"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div className="reader-sheet-section hide-mobile">
                <div className="reader-sheet-label">Page Width</div>
                <div className="reader-seg-group" role="group" aria-label="Reading width">
                  {WIDTHS.map((w) => (
                    <button
                      key={w.value}
                      type="button"
                      className={`reader-seg-btn ${readerWidth === w.value ? 'is-active' : ''}`}
                      onClick={() => onChangeReaderWidth(w.value)}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="reader-sheet-section">
                <div className="reader-sheet-label">Glossary Highlights</div>
                <div className="reader-seg-group" role="group" aria-label="Term highlights">
                  <button
                    type="button"
                    className={`reader-seg-btn ${showHighlights ? 'is-active' : ''}`}
                    onClick={() => onToggleHighlights(true)}
                  >
                    Visible
                  </button>
                  <button
                    type="button"
                    className={`reader-seg-btn ${!showHighlights ? 'is-active' : ''}`}
                    onClick={() => onToggleHighlights(false)}
                  >
                    Hidden
                  </button>
                </div>
              </div>

              <div className="reader-shortcuts-hint hide-mobile">
                Shortcuts: <kbd>←</kbd> <kbd>→</kbd> chapters · <kbd>S</kbd> settings ·{' '}
                <kbd>G</kbd> glossary · <kbd>H</kbd> highlights · <kbd>V</kbd> version
              </div>
            </div>
          )}

          {activeTab === 'chapter' && (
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

              <div className="reader-sheet-section">
                <div className="reader-sheet-label">Navigate</div>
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
                <div className="reader-sheet-label">Version</div>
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

              <div className="reader-sheet-section">
                <div className="reader-sheet-label">Auto-Prepare Next</div>
                <div className="reader-seg-group" role="group" aria-label="Auto-prepare next chapter">
                  <button
                    type="button"
                    className={`reader-seg-btn ${autoPrepareNext ? 'is-active' : ''}`}
                    onClick={() => onToggleAutoPrepareNext(true)}
                  >
                    On
                  </button>
                  <button
                    type="button"
                    className={`reader-seg-btn ${!autoPrepareNext ? 'is-active' : ''}`}
                    onClick={() => onToggleAutoPrepareNext(false)}
                  >
                    Off
                  </button>
                </div>
                <div className="reader-sheet-hint muted">
                  Fetches &amp; paraphrases the next chapter while you read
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

              <div className="reader-sheet-actions-grid">
                <button
                  type="button"
                  className="reader-sheet-full-btn"
                  onClick={() => {
                    onClose();
                    onOpenGlossary();
                  }}
                >
                  <Languages size={15} />
                  <span>Glossary ({glossaryCount})</span>
                </button>

                <button
                  type="button"
                  className="reader-sheet-full-btn"
                  onClick={() => {
                    onClose();
                    onOpenAiSettings();
                  }}
                >
                  <SlidersHorizontal size={15} />
                  <span>AI Settings</span>
                </button>
              </div>

              {!isMerged && (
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
                  <span>
                    {isRefetching ? 'Refetching...' : 'Refetch Original Chapter'}
                  </span>
                </button>
              )}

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
                  <span className="reader-sheet-ellipsis">
                    Back to {data.novel.title}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
