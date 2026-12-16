import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowUp } from 'lucide-react';
import { useAppOutletContext } from '@/components/Layout';
import { GlossaryDrawer } from '@/features/glossary/components/GlossaryDrawer';
import { AddToLibraryModal } from '@/features/libraries/components/AddToLibraryModal';
import { AiSettingsModal } from '@/features/settings/components/AiSettingsModal';
import type { ReaderFont, ReaderTheme, ReaderWidth } from '@/types';
import {
  DEFAULT_FONT_SIZE,
  DEFAULT_LINE_HEIGHT,
  getStoredAutoPrepareNext,
  getStoredFixMissingBrackets,
  getStoredFontFamily,
  getStoredFontSize,
  getStoredFormatSystemPanels,
  getStoredGlossaryEnabled,
  getStoredLineHeight,
  getStoredReaderWidth,
  getStoredShowHighlights,
  setStoredAutoPrepareNext,
  setStoredFixMissingBrackets,
  setStoredFontFamily,
  setStoredFontSize,
  setStoredFormatSystemPanels,
  setStoredGlossaryEnabled,
  setStoredLineHeight,
  setStoredReaderWidth,
  setStoredShowHighlights,
} from '@/utils/storage';
import { useNextChapterPrefetch } from '../hooks/useNextChapterPrefetch';
import { useReaderChapter } from '../hooks/useReaderChapter';
import { useReadingProgress } from '../hooks/useReadingProgress';
import { useTermPopover } from '../hooks/useTermPopover';
import { ChapterContentsDrawer } from './ChapterContentsDrawer';
import { ReaderContent } from './ReaderContent';
import { ReaderHeaderBar } from './ReaderHeaderBar';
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
  const [barVisible, setBarVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const [fontFamily, setFontFamily] = useState<ReaderFont>(() =>
    getStoredFontFamily(),
  );
  const [fontSize, setFontSize] = useState<number>(() => getStoredFontSize());
  const [lineHeight, setLineHeight] = useState<number>(() =>
    getStoredLineHeight(),
  );
  const [readerWidth, setReaderWidth] = useState<ReaderWidth>(() =>
    getStoredReaderWidth(),
  );
  const [showHighlights, setShowHighlights] = useState<boolean>(() =>
    getStoredShowHighlights(),
  );
  const [glossaryEnabled, setGlossaryEnabled] = useState<boolean>(() =>
    getStoredGlossaryEnabled(),
  );
  const [fixMissingBrackets, setFixMissingBrackets] = useState<boolean>(() =>
    getStoredFixMissingBrackets(),
  );
  const [formatSystemPanels, setFormatSystemPanels] = useState<boolean>(() =>
    getStoredFormatSystemPanels(),
  );
  const [autoPrepareNext, setAutoPrepareNext] = useState<boolean>(() =>
    getStoredAutoPrepareNext(),
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [contentsOpen, setContentsOpen] = useState(false);
  const [libraryModalOpen, setLibraryModalOpen] = useState(false);
  const [novelAiSettingsOpen, setNovelAiSettingsOpen] = useState(false);

  const closePopoverRef = useRef<() => void>(() => {});
  const handleChapterReset = useCallback(() => {
    closePopoverRef.current();
  }, []);

  const readerNovelIdRef = useRef<string | null>(null);

  const handleOpenNovelAiSettings = useCallback(() => {
    setToolbarOpen(false);
    if (readerNovelIdRef.current) {
      setNovelAiSettingsOpen(true);
    } else {
      onOpenAiSettings();
    }
  }, [onOpenAiSettings]);

  const { setNovelAiOverride } = useAppOutletContext();
  const reader = useReaderChapter({
    chapterId,
    isMerged,
    glossaryEnabled,
    onChapterReset: handleChapterReset,
    onOpenAiSettings: handleOpenNovelAiSettings,
    onNotify,
  });

  readerNovelIdRef.current = reader.data?.novel.id ?? null;

  useEffect(() => {
    const activeNovel = reader.data?.novel;
    if (!activeNovel?.id) return;
    setNovelAiOverride({
      novelId: activeNovel.id,
      novelTitle: activeNovel.title,
    });
    return () => setNovelAiOverride(null);
  }, [reader.data?.novel?.id, reader.data?.novel?.title, setNovelAiOverride]);

  const term = useTermPopover({
    enabled: glossaryEnabled,
    chapterId,
    isMerged,
    data: reader.data,
    glossary: reader.glossary,
    glossaryLang: reader.glossaryLang,
    activeLanguage: reader.activeLanguage,
    activeVersion: reader.activeVersion,
    onDataChange: reader.setData,
    onGlossaryChange: reader.setGlossary,
    onCloseDrawer: () => setDrawerOpen(false),
    onNotify,
  });

  closePopoverRef.current = term.closePopover;

  const syncScrollIndicators = useCallback(() => {
    const y = window.scrollY;
    const docHeight =
      document.documentElement.scrollHeight - window.innerHeight;
    const pct =
      docHeight > 0 ? Math.min(100, Math.max(0, (y / docHeight) * 100)) : 0;
    setProgress(pct);
    setShowScrollTop(y > 420);
  }, []);

  useReadingProgress({
    chapterId,
    isMerged,
    data: reader.data,
    activeVersion: reader.activeVersion,
    activeLanguage: reader.activeLanguage,
    proseRef: term.proseRef,
    onRestoreVersion: reader.handleSwitchVersion,
    onSyncScrollUi: syncScrollIndicators,
  });

  const nextPrefetch = useNextChapterPrefetch({
    enabled: autoPrepareNext,
    isMerged,
    language: reader.activeLanguage,
    currentChapterId: chapterId,
    nextChapterId: reader.data?.next_id,
    hasContent: Boolean(reader.data?.content),
    progress,
  });

  useEffect(() => {
    setToolbarOpen(false);
    setContentsOpen(false);
    setLibraryModalOpen(false);
    setBarVisible(true);
    setProgress(0);
    setShowScrollTop(false);
  }, [chapterId]);

  useEffect(() => {
    if (term.popover) {
      setToolbarOpen(false);
    }
  }, [term.popover]);

  // Track scroll progress, auto-hide bar on mobile downward scroll, and scroll-to-top visibility
  useEffect(() => {
    let lastY = window.scrollY;
    let rafId: number | null = null;

    function updateOnScroll() {
      rafId = null;
      const y = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (y / docHeight) * 100)) : 0;

      setProgress(pct);
      setShowScrollTop(y > 420);

      const delta = y - lastY;
      const isMobile = window.innerWidth < 768;

      if (isMobile) {
        if (y < 60 || pct > 96) {
          setBarVisible(true);
        } else if (delta > 14) {
          setBarVisible(false);
          setToolbarOpen(false);
        } else if (delta < -14) {
          setBarVisible(true);
        }
      } else {
        setBarVisible(true);
      }

      lastY = y;
    }

    function onScroll() {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateOnScroll);
      }
    }

    updateOnScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [chapterId, reader.data?.content]);

  const handleToggleHighlights = useCallback((enabled: boolean) => {
    setShowHighlights(enabled);
    setStoredShowHighlights(enabled);
  }, []);

  const handleToggleGlossaryEnabled = useCallback((enabled: boolean) => {
    setGlossaryEnabled(enabled);
    setStoredGlossaryEnabled(enabled);
  }, []);

  const handleToggleFixMissingBrackets = useCallback((enabled: boolean) => {
    setFixMissingBrackets(enabled);
    setStoredFixMissingBrackets(enabled);
  }, []);

  const handleToggleFormatSystemPanels = useCallback((enabled: boolean) => {
    setFormatSystemPanels(enabled);
    setStoredFormatSystemPanels(enabled);
  }, []);

  const handleToggleAutoPrepareNext = useCallback((enabled: boolean) => {
    setAutoPrepareNext(enabled);
    setStoredAutoPrepareNext(enabled);
  }, []);

  // Desktop keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (term.popover) {
          term.closePopover();
        } else if (toolbarOpen) {
          setToolbarOpen(false);
        } else if (contentsOpen) {
          setContentsOpen(false);
        } else if (libraryModalOpen) {
          setLibraryModalOpen(false);
        } else if (drawerOpen) {
          setDrawerOpen(false);
        } else if (novelAiSettingsOpen) {
          setNovelAiSettingsOpen(false);
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (
        drawerOpen ||
        contentsOpen ||
        libraryModalOpen ||
        novelAiSettingsOpen ||
        term.popover
      ) {
        return;
      }

      const active = document.activeElement as HTMLElement | null;
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowLeft' && reader.data?.previous_id) {
        e.preventDefault();
        onNavigateChapter(reader.data.previous_id);
      } else if (e.key === 'ArrowRight' && reader.data?.next_id) {
        e.preventDefault();
        onNavigateChapter(reader.data.next_id);
      } else if (e.key === 's' || e.key === 'S' || e.key === 't' || e.key === 'T') {
        e.preventDefault();
        setToolbarOpen((open) => !open);
      } else if ((e.key === 'g' || e.key === 'G') && reader.data) {
        e.preventDefault();
        setToolbarOpen(false);
        setDrawerOpen((open) => !open);
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        handleToggleHighlights(!showHighlights);
      } else if ((e.key === 'v' || e.key === 'V') && reader.data?.has_paraphrased) {
        e.preventDefault();
        void reader.handleSwitchVersion(
          reader.activeVersion === 'paraphrased' ? 'original' : 'paraphrased',
        );
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    contentsOpen,
    drawerOpen,
    handleToggleHighlights,
    libraryModalOpen,
    novelAiSettingsOpen,
    onNavigateChapter,
    reader,
    showHighlights,
    term.closePopover,
    term.popover,
    toolbarOpen,
  ]);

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

  function handleChangeReaderWidth(next: ReaderWidth) {
    setReaderWidth(next);
    setStoredReaderWidth(next);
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

    if (toolbarOpen) {
      setToolbarOpen(false);
      return;
    }

    // On mobile, tapping plain prose toggles the compact reader bar for distraction-free reading
    if (window.innerWidth < 768) {
      setBarVisible((visible) => !visible);
    }
  }

  const glossaryCount = Object.keys(reader.glossary).length;

  return (
    <div className="reader-shell">
      <ReaderHeaderBar
        visible={barVisible}
        progress={progress}
        toolbarOpen={toolbarOpen}
        data={reader.data}
        activeLanguage={reader.activeLanguage}
        toggleTargetLanguage={reader.toggleTargetLanguage}
        activeVersion={reader.activeVersion}
        isTranslating={reader.isTranslating}
        isParaphrasing={reader.isParaphrasing}
        isRefetching={reader.isRefetching}
        glossaryCount={glossaryCount}
        onBackToNovel={onBackToNovel}
        onNavigateChapter={onNavigateChapter}
        onSwitchVersion={(v) => void reader.handleSwitchVersion(v)}
        onToggleLanguage={() => void reader.handleToggleLanguage()}
        onParaphrase={(force) => void reader.handleParaphrase(force)}
        onOpenGlossary={() => {
          setToolbarOpen(false);
          setDrawerOpen(true);
        }}
        onToggleToolbar={() => setToolbarOpen((open) => !open)}
      />

      <ReaderContent
        data={reader.data}
        loading={reader.loading}
        error={reader.error}
        isRefetching={reader.isRefetching}
        isTranslating={reader.isTranslating}
        activeLanguage={reader.activeLanguage}
        activeVersion={reader.activeVersion}
        nextPrefetchStatus={nextPrefetch.status}
        fontFamily={fontFamily}
        fontSize={fontSize}
        lineHeight={lineHeight}
        readerWidth={readerWidth}
        showHighlights={showHighlights}
        glossaryEnabled={glossaryEnabled}
        fixMissingBrackets={fixMissingBrackets}
        formatSystemPanels={formatSystemPanels}
        proseRef={term.proseRef}
        onRefetch={() => void reader.handleRefetch()}
        onContentClick={handleContentClick}
        onProseSelection={term.handleProseSelection}
        onBackToNovel={onBackToNovel}
        onSwitchVersion={(v) => void reader.handleSwitchVersion(v)}
        onNavigateChapter={onNavigateChapter}
      />

      <ReaderToolbar
        open={toolbarOpen}
        isMerged={isMerged}
        data={reader.data}
        activeLanguage={reader.activeLanguage}
        activeVersion={reader.activeVersion}
        isTranslating={reader.isTranslating}
        isParaphrasing={reader.isParaphrasing}
        isRefetching={reader.isRefetching}
        showHighlights={showHighlights}
        glossaryEnabled={glossaryEnabled}
        fixMissingBrackets={fixMissingBrackets}
        formatSystemPanels={formatSystemPanels}
        autoPrepareNext={autoPrepareNext}
        glossaryCount={glossaryCount}
        fontFamily={fontFamily}
        fontSize={fontSize}
        lineHeight={lineHeight}
        readerWidth={readerWidth}
        theme={theme}
        onBackToNovel={onBackToNovel}
        onNavigateChapter={onNavigateChapter}
        onOpenContents={() => setContentsOpen(true)}
        onOpenAddToLibrary={() => setLibraryModalOpen(true)}
        onSwitchVersion={(v) => void reader.handleSwitchVersion(v)}
        onChangeLanguage={(lang) => void reader.handleChangeLanguage(lang)}
        onRetranslate={() => void reader.handleRetranslate(true)}
        onParaphrase={(force) => void reader.handleParaphrase(force)}
        onRefetch={() => void reader.handleRefetch()}
        onToggleHighlights={handleToggleHighlights}
        onToggleGlossaryEnabled={handleToggleGlossaryEnabled}
        onToggleFixMissingBrackets={handleToggleFixMissingBrackets}
        onToggleFormatSystemPanels={handleToggleFormatSystemPanels}
        onToggleAutoPrepareNext={handleToggleAutoPrepareNext}
        onOpenGlossary={() => setDrawerOpen(true)}
        onChangeFontFamily={handleChangeFontFamily}
        onUpdateFontSize={updateFontSize}
        onResetFontSize={resetFontSize}
        onUpdateLineHeight={updateLineHeight}
        onResetLineHeight={resetLineHeight}
        onChangeReaderWidth={handleChangeReaderWidth}
        onChangeTheme={onChangeTheme}
        onClose={() => setToolbarOpen(false)}
      />

      {showScrollTop && !toolbarOpen && !term.popover && (
        <button
          type="button"
          className="reader-scroll-top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
          title="Back to top"
        >
          <ArrowUp size={16} />
        </button>
      )}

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
          novelId={reader.data.novel.id}
          novelTitle={reader.data.novel.title}
          novelDomain={reader.data.novel.domain}
          language={reader.glossaryLang}
          terms={reader.glossary}
          saving={term.savingTerm}
          onSave={term.saveAllGlossary}
          onWtrLabLinkChanged={term.refreshChapter}
          onNotify={onNotify}
          onClose={() => setDrawerOpen(false)}
        />
      )}

      {contentsOpen && reader.data && (
        <ChapterContentsDrawer
          novelId={reader.data.novel.id}
          novelTitle={reader.data.novel.title}
          currentChapterId={chapterId}
          isMerged={isMerged}
          onSelectChapter={onNavigateChapter}
          onClose={() => setContentsOpen(false)}
        />
      )}

      {libraryModalOpen && reader.data && (
        <AddToLibraryModal
          novelId={reader.data.novel.id}
          novelTitle={reader.data.novel.title}
          onNotify={onNotify}
          onClose={() => setLibraryModalOpen(false)}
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
