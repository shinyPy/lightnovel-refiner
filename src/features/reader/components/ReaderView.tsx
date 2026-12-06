import { useCallback, useEffect, useRef, useState } from 'react';
import { GlossaryDrawer } from '@/features/glossary/components/GlossaryDrawer';
import type { ReaderTheme } from '@/types';
import { getStoredFontSize, setStoredFontSize } from '@/utils/storage';
import { useReaderChapter } from '../hooks/useReaderChapter';
import { useTermPopover } from '../hooks/useTermPopover';
import { ReaderContent } from './ReaderContent';
import { ReaderToolbar } from './ReaderToolbar';
import { TermPopover } from './TermPopover';

interface ReaderViewProps {
  chapterId: string;
  theme: ReaderTheme;
  onChangeTheme: (theme: ReaderTheme) => void;
  onBackToNovel: (novelId: string) => void;
  onNavigateChapter: (chapterId: string) => void;
  onOpenAiSettings: () => void;
  onNotify: (msg: string) => void;
}

export function ReaderView({
  chapterId,
  theme,
  onChangeTheme,
  onBackToNovel,
  onNavigateChapter,
  onOpenAiSettings,
  onNotify,
}: ReaderViewProps) {
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [fontSize, setFontSize] = useState<number>(() => getStoredFontSize(19));
  const [showHighlights, setShowHighlights] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const closePopoverRef = useRef<() => void>(() => {});
  const handleChapterReset = useCallback(() => {
    closePopoverRef.current();
  }, []);

  const reader = useReaderChapter({
    chapterId,
    onChapterReset: handleChapterReset,
    onOpenAiSettings,
    onNotify,
  });

  const term = useTermPopover({
    chapterId,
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
    setMobileToolsOpen(false);
  }, [chapterId]);

  function updateFontSize(delta: number) {
    setFontSize((prev) => {
      const next = Math.min(28, Math.max(14, prev + delta));
      setStoredFontSize(next);
      return next;
    });
  }

  return (
    <div>
      <ReaderToolbar
        data={reader.data}
        activeVersion={reader.activeVersion}
        isParaphrasing={reader.isParaphrasing}
        isRefetching={reader.isRefetching}
        mobileToolsOpen={mobileToolsOpen}
        showHighlights={showHighlights}
        glossaryCount={Object.keys(reader.glossary).length}
        fontSize={fontSize}
        theme={theme}
        onBackToNovel={onBackToNovel}
        onSwitchVersion={(v) => void reader.handleSwitchVersion(v)}
        onParaphrase={(force) => void reader.handleParaphrase(force)}
        onToggleMobileTools={() => setMobileToolsOpen((open) => !open)}
        onRefetch={() => void reader.handleRefetch()}
        onOpenAiSettings={onOpenAiSettings}
        onToggleHighlights={() => setShowHighlights((s) => !s)}
        onOpenGlossary={() => setDrawerOpen(true)}
        onUpdateFontSize={updateFontSize}
        onChangeTheme={onChangeTheme}
      />

      <ReaderContent
        data={reader.data}
        loading={reader.loading}
        error={reader.error}
        isRefetching={reader.isRefetching}
        fontSize={fontSize}
        showHighlights={showHighlights}
        proseRef={term.proseRef}
        onRefetch={() => void reader.handleRefetch()}
        onProseClick={term.handleProseClick}
        onProseSelection={term.handleProseSelection}
        onNavigateChapter={onNavigateChapter}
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
    </div>
  );
}
