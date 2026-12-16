import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  DownloadCloud,
  FolderPlus,
  Globe,
  Languages,
  List,
  Loader2,
  MoreHorizontal,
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
import { LANGUAGE_OPTIONS, getLanguageLabel } from '@/utils/languages';

type ToolbarTab = 'read' | 'display' | 'settings' | 'more';

interface ReaderToolbarProps {
  open: boolean;
  isMerged?: boolean;
  data: ReadChapterResponse | null;
  activeLanguage: string | null;
  activeVersion: ChapterVersion;
  isTranslating: boolean;
  isParaphrasing: boolean;
  isRefetching: boolean;
  showHighlights: boolean;
  glossaryEnabled: boolean;
  fixMissingBrackets: boolean;
  formatSystemPanels: boolean;
  autoPrepareNext: boolean;
  glossaryCount: number;
  fontFamily: ReaderFont;
  fontSize: number;
  lineHeight: number;
  readerWidth: ReaderWidth;
  theme: ReaderTheme;
  onBackToNovel: (novelId: string) => void;
  onNavigateChapter: (chapterId: string) => void;
  onOpenContents: () => void;
  onOpenAddToLibrary: () => void;
  onSwitchVersion: (version: ChapterVersion) => void;
  onChangeLanguage: (language: string | null) => void;
  onRetranslate: () => void;
  onParaphrase: (force: boolean) => void;
  onRefetch: () => void;
  onToggleHighlights: (enabled: boolean) => void;
  onToggleGlossaryEnabled: (enabled: boolean) => void;
  onToggleFixMissingBrackets: (enabled: boolean) => void;
  onToggleFormatSystemPanels: (enabled: boolean) => void;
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
  activeLanguage,
  activeVersion,
  isTranslating,
  isParaphrasing,
  isRefetching,
  showHighlights,
  glossaryEnabled,
  fixMissingBrackets,
  formatSystemPanels,
  autoPrepareNext,
  glossaryCount,
  fontFamily,
  fontSize,
  lineHeight,
  readerWidth,
  theme,
  onBackToNovel,
  onNavigateChapter,
  onOpenContents,
  onOpenAddToLibrary,
  onSwitchVersion,
  onChangeLanguage,
  onRetranslate,
  onParaphrase,
  onRefetch,
  onToggleHighlights,
  onToggleGlossaryEnabled,
  onToggleFixMissingBrackets,
  onToggleFormatSystemPanels,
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
  const [activeTab, setActiveTab] = useState<ToolbarTab>('read');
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
        aria-label="Reader toolbar"
        aria-hidden={!open}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="reader-sheet-handle" aria-hidden="true">
          <span />
        </div>

        <div className="reader-sheet-header">
          <div className="reader-sheet-tabbar" role="tablist" aria-label="Reader toolbar sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'read'}
              className={`reader-sheet-tabbtn ${activeTab === 'read' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('read')}
            >
              <BookOpen size={15} />
              <span>Read</span>
            </button>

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
              aria-selected={activeTab === 'settings'}
              className={`reader-sheet-tabbtn ${activeTab === 'settings' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              <SlidersHorizontal size={15} />
              <span>Settings</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'more'}
              className={`reader-sheet-tabbtn ${activeTab === 'more' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('more')}
            >
              <MoreHorizontal size={15} />
              <span>More</span>
            </button>
          </div>

          <button
            type="button"
            className="reader-icon-btn"
            onClick={onClose}
            aria-label="Close reader toolbar"
            title="Close (Esc)"
          >
            <X size={16} />
          </button>
        </div>

        <div className="reader-sheet-panel">
          {activeTab === 'read' && (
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
                <div className="reader-sheet-label">Chapters</div>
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

              <button
                type="button"
                className="reader-sheet-full-btn"
                disabled={!data?.novel.id}
                onClick={() => {
                  onClose();
                  onOpenContents();
                }}
              >
                <List size={15} />
                <span>Contents</span>
              </button>

              <button
                type="button"
                className="reader-sheet-full-btn"
                disabled={!data}
                onClick={() => {
                  onClose();
                  onOpenGlossary();
                }}
              >
                <Languages size={15} />
                <span>Edit Glossary / Terms ({glossaryCount})</span>
              </button>

              <button
                type="button"
                className="reader-sheet-full-btn"
                disabled={!data?.novel.id}
                onClick={() => {
                  onClose();
                  onOpenAddToLibrary();
                }}
              >
                <FolderPlus size={15} />
                <span>Add to Library</span>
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
                  <span className="reader-sheet-ellipsis">
                    Back to {data.novel.title}
                  </span>
                </button>
              )}
            </div>
          )}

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

              <div className="reader-sheet-grid-2">
                <div className="reader-sheet-section">
                  <div className="reader-sheet-label">Fix Brackets</div>
                  <div className="reader-seg-group" role="group" aria-label="Fix missing brackets">
                    <button
                      type="button"
                      className={`reader-seg-btn ${fixMissingBrackets ? 'is-active' : ''}`}
                      onClick={() => onToggleFixMissingBrackets(true)}
                    >
                      On
                    </button>
                    <button
                      type="button"
                      className={`reader-seg-btn ${!fixMissingBrackets ? 'is-active' : ''}`}
                      onClick={() => onToggleFixMissingBrackets(false)}
                    >
                      Off
                    </button>
                  </div>
                </div>

                <div className="reader-sheet-section">
                  <div className="reader-sheet-label">System Panels</div>
                  <div className="reader-seg-group" role="group" aria-label="Format brackets as system panels">
                    <button
                      type="button"
                      className={`reader-seg-btn ${formatSystemPanels ? 'is-active' : ''}`}
                      onClick={() => onToggleFormatSystemPanels(true)}
                    >
                      On
                    </button>
                    <button
                      type="button"
                      className={`reader-seg-btn ${!formatSystemPanels ? 'is-active' : ''}`}
                      onClick={() => onToggleFormatSystemPanels(false)}
                    >
                      Off
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="reader-sheet-content">
              <div className="reader-sheet-section">
                <div className="reader-sheet-label">Reading Language</div>
                <select
                  className="input"
                  aria-label="Reading language"
                  value={activeLanguage ?? ''}
                  disabled={isTranslating}
                  onChange={(e) => onChangeLanguage(e.target.value || null)}
                >
                  <option value="">
                    Original{data?.novel.language ? ` (${getLanguageLabel(data.novel.language)})` : ''}
                  </option>
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {activeLanguage && data?.translation_engine && (
                  <div className="reader-sheet-hint muted">
                    Translated via {data.translation_engine}
                    {data.is_localized ? ' · 1-Pass AI Localized' : ' · Literal'}
                  </div>
                )}
              </div>

              <div className="reader-sheet-section">
                <div className="reader-sheet-label">Chapter Version</div>
                <div className="reader-seg-group" role="group" aria-label="Chapter version">
                  <button
                    type="button"
                    className={`reader-seg-btn ${activeVersion === 'original' ? 'is-active' : ''}`}
                    onClick={() => onSwitchVersion('original')}
                  >
                    {activeLanguage
                      ? data?.is_localized
                        ? 'AI Localized'
                        : 'Literal'
                      : 'Original'}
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
                    {activeLanguage && data?.is_localized
                      ? 'Extra Polish'
                      : 'Paraphrased'}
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
                  {activeLanguage
                    ? `Fetches & translates the next chapter into ${getLanguageLabel(activeLanguage)} while you read`
                    : 'Fetches & paraphrases the next chapter while you read'}
                </div>
              </div>

              <div className="reader-sheet-section">
                <div className="reader-sheet-label">Glossary Terms</div>
                <div className="reader-seg-group" role="group" aria-label="Glossary terms interaction">
                  <button
                    type="button"
                    className={`reader-seg-btn ${glossaryEnabled ? 'is-active' : ''}`}
                    onClick={() => onToggleGlossaryEnabled(true)}
                  >
                    On
                  </button>
                  <button
                    type="button"
                    className={`reader-seg-btn ${!glossaryEnabled ? 'is-active' : ''}`}
                    onClick={() => onToggleGlossaryEnabled(false)}
                  >
                    Off
                  </button>
                </div>
                <div className="reader-sheet-hint muted">
                  {glossaryEnabled
                    ? 'Applies saved glossary replacements & tap-to-edit popups'
                    : 'Disabled — restores original un-replaced terms'}
                </div>
              </div>

              <div className="reader-sheet-section">
                <div className="reader-sheet-label">Glossary</div>
                <button
                  type="button"
                  className="reader-sheet-full-btn"
                  disabled={!data}
                  onClick={() => {
                    onClose();
                    onOpenGlossary();
                  }}
                >
                  <Languages size={15} />
                  <span>Glossary ({glossaryCount})</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'more' && (
            <div className="reader-sheet-content">
              {activeLanguage && (
                <button
                  type="button"
                  className="reader-sheet-full-btn is-primary"
                  disabled={isTranslating || isRefetching}
                  onClick={onRetranslate}
                >
                  {isTranslating ? (
                    <Loader2 size={15} className="spin" />
                  ) : (
                    <Globe size={15} />
                  )}
                  <span>
                    {isTranslating
                      ? 'Translating...'
                      : `Retranslate (${getLanguageLabel(activeLanguage)})`}
                  </span>
                </button>
              )}

              <button
                type="button"
                className={`reader-sheet-full-btn ${activeLanguage ? '' : 'is-primary'}`}
                disabled={!data?.content || isParaphrasing || isTranslating || isRefetching}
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
                      : activeLanguage && data?.is_localized
                        ? 'Run Extra Paraphrase Pass'
                        : 'Paraphrase Chapter'}
                </span>
              </button>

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

              <div className="reader-shortcuts-hint hide-mobile">
                Shortcuts: <kbd>←</kbd> <kbd>→</kbd> chapters · <kbd>S</kbd> toolbar ·{' '}
                <kbd>G</kbd> glossary · <kbd>H</kbd> highlights · <kbd>V</kbd> version
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
