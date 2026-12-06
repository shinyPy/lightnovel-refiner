import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { GlossaryDrawer } from '@/features/glossary/components/GlossaryDrawer';
import { AiSettingsModal } from '@/features/settings/components/AiSettingsModal';
import type { ReaderFont, ReaderTheme } from '@/types';
import {
  DEFAULT_FONT_SIZE,
  DEFAULT_LINE_HEIGHT,
  getStoredFontFamily,
  getStoredFontSize,
  getStoredLineHeight,
  getStoredShowHighlights,
  setStoredFontFamily,
  setStoredFontSize,
  setStoredLineHeight,
  setStoredShowHighlights,
} from '@/utils/storage';
import { useReaderChapter } from '../hooks/useReaderChapter';
import { useTermPopover } from '../hooks/useTermPopover';
import { ReaderContent } from './ReaderContent';
import { ReaderToolbar } from './ReaderToolbar';
import { TermPopover } from './TermPopover';

interface ReaderViewProps {
  chapterId: string;
  isMerged?: boolean;
  theme: ReaderTheme;
  onChangeTheme: (theme: ReaderTheme) => void;
  onBackToNovel: (novelId: string) => void;
  onNavigateChapter: (chapterId: string) => void;
  onOpenAiSettings: () => void;
  onNotify: (msg: string) => void;
}

export function ReaderView({
  chapterId,
  isMerged = false,
  theme,
  onChangeTheme,
  onBackToNovel,
  onNavigateChapter,
  onOpenAiSettings,
  onNotify,
}: ReaderViewProps) {
  const [toolbarOpen, setToolbarOpen] = useState(false);
  const [fontFamily, setFontFamily] = useState<ReaderFont>(() =>
    getStoredFontFamily(),
  );
  const [fontSize, setFontSize] = useState<number>(() => getStoredFontSize());
  const [lineHeight, setLineHeight] = useState<number>(() =>
    getStoredLineHeight(),
  );
  const [showHighlights, setShowHighlights] = useState<boolean>(() =>
    getStoredShowHighlights(),
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [novelAiSettingsOpen, setNovelAiSettingsOpen] = useState(false);

  const closePopoverRef = useRef<() => void>(() => {});
  const handleChapterReset = useCallback(() => {
    closePopoverRef.current();
  }, []);

  const handleOpenNovelAiSettings = useCallback(() => {
    setToolbarOpen(false);
    if (readerNovelIdRef.current) {
      setNovelAiSettingsOpen(true);
    } else {
      onOpenAiSettings();
    }
  }, [onOpenAiSettings]);

  const readerNovelIdRef = useRef<string | null>(null);

  const reader = useReaderChapter({
    chapterId,
    isMerged,
    onChapterReset: handleChapterReset,
    onOpenAiSettings: handleOpenNovelAiSettings,
    onNotify,
  });

  readerNovelIdRef.current = reader.data?.novel.id ?? null;

  const term = useTermPopover({
    chapterId,
    isMerged,
    data: reader.data,
    glossary: reader.glossary,
    glossaryLang: reader.glossaryLang,
    activeVersion: reader.activeVersion,
    onDataChange: reader.setData,
    onGlossaryChange: reader.setGlossary,
    onCloseDrawer: () => setDrawerOpen(false),
    onNotify,
  });

  closePopoverRef.current = term.closePopover;

  useEffect(() => {
    setToolbarOpen(false);
  }, [chapterId]);

  useEffect(() => {
    if (term.popover) {
      setToolbarOpen(false);
    }
  }, [term.popover]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (term.popover) {
          term.closePopover();
        } else if (toolbarOpen) {
          setToolbarOpen(false);
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [term.popover, term.closePopover, toolbarOpen]);

  function handleChangeFontFamily(next: ReaderFont) {
    setFontFamily(next);
    setStoredFontFamily(next);
  }

  function updateFontSize(delta: number) {
    setFontSize((prev) => {
      const next = Math.min(32, Math.max(12, prev + delta));
      setStoredFontSize(next);
      return next;
    });
  }

  function resetFontSize() {
    setFontSize(DEFAULT_FONT_SIZE);
    setStoredFontSize(DEFAULT_FONT_SIZE);
  }

  function updateLineHeight(delta: number) {
    setLineHeight((prev) => {
      const next = Math.min(
        2.5,
        Math.max(1.2, Math.round((prev + delta) * 10) / 10),
      );
      setStoredLineHeight(next);
      return next;
    });
  }

  function resetLineHeight() {
    setLineHeight(DEFAULT_LINE_HEIGHT);
    setStoredLineHeight(DEFAULT_LINE_HEIGHT);
  }

  function handleToggleHighlights(enabled: boolean) {
    setShowHighlights(enabled);
    setStoredShowHighlights(enabled);
  }

  function handleContentClick(e: MouseEvent<HTMLElement>) {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea')) {
      return;
    }

    if (term.proseRef.current?.contains(target)) {
      const handled = term.handleProseClick(e as MouseEvent<HTMLDivElement>);
      if (handled) return;
    } else if (term.popover) {
      term.closePopover();
      return;
    } else {
      const sel = window.getSelection();
      if (sel && sel.toString().trim().length > 0) {
        return;
      }
    }

    setToolbarOpen((open) => !open);
  }

  return (
    <div>
      <ReaderContent
        data={reader.data}
        loading={reader.loading}
        error={reader.error}
        isRefetching={reader.isRefetching}
        fontFamily={fontFamily}
        fontSize={fontSize}
        lineHeight={lineHeight}
        showHighlights={showHighlights}
        proseRef={term.proseRef}
        onRefetch={() => void reader.handleRefetch()}
        onContentClick={handleContentClick}
        onProseSelection={term.handleProseSelection}
        onNavigateChapter={onNavigateChapter}
      />

      <ReaderToolbar
        open={toolbarOpen}
        data={reader.data}
        activeVersion={reader.activeVersion}
        isParaphrasing={reader.isParaphrasing}
        isRefetching={reader.isRefetching}
        showHighlights={showHighlights}
        glossaryCount={Object.keys(reader.glossary).length}
        fontFamily={fontFamily}
        fontSize={fontSize}
        lineHeight={lineHeight}
        theme={theme}
        onBackToNovel={onBackToNovel}
        onNavigateChapter={onNavigateChapter}
        onSwitchVersion={(v) => void reader.handleSwitchVersion(v)}
        onParaphrase={(force) => void reader.handleParaphrase(force)}
        onRefetch={() => void reader.handleRefetch()}
        onOpenAiSettings={handleOpenNovelAiSettings}
        onToggleHighlights={handleToggleHighlights}
        onOpenGlossary={() => setDrawerOpen(true)}
        onChangeFontFamily={handleChangeFontFamily}
        onUpdateFontSize={updateFontSize}
        onResetFontSize={resetFontSize}
        onUpdateLineHeight={updateLineHeight}
        onResetLineHeight={resetLineHeight}
        onChangeTheme={onChangeTheme}
        onClose={() => setToolbarOpen(false)}
      />

      {term.popover && (
        <TermPopover
          popover={term.popover}
          glossary={reader.glossary}
          termOptions={term.termOptions}
          loadingOptions={term.loadingOptions}
          editingCustomTerm={term.editingCustomTerm}
          draftTerm={term.draftTerm}
          savingTerm={term.savingTerm}
          onDraftTermChange={term.setDraftTerm}
          onStartCustomEdit={() => term.setEditingCustomTerm(true)}
          onSaveTerm={(override) => void term.saveSingleTerm(override)}
          onClose={term.closePopover}
        />
      )}

      {drawerOpen && reader.data && (
        <GlossaryDrawer
          language={reader.glossaryLang}
          terms={reader.glossary}
          saving={term.savingTerm}
          onSave={term.saveAllGlossary}
          onClose={() => setDrawerOpen(false)}
        />
      )}

      {novelAiSettingsOpen && reader.data?.novel.id && (
        <AiSettingsModal
          novelId={reader.data.novel.id}
          novelTitle={reader.data.novel.title}
          onClose={() => setNovelAiSettingsOpen(false)}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
