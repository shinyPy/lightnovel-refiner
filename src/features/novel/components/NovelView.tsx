import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookDown,
  BookOpen,
  FolderPlus,
  GitMerge,
  Globe,
  Languages,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { api } from '@/api';
import { useAppOutletContext } from '@/components/Layout';
import { GlossaryDrawer } from '@/features/glossary/components/GlossaryDrawer';
import { AddToLibraryModal } from '@/features/libraries/components/AddToLibraryModal';
import { AiSettingsModal } from '@/features/settings/components/AiSettingsModal';
import { LANGUAGE_OPTIONS } from '@/utils/languages';
import { NOVEL_CHAPTER_PAGE_SIZE, useNovelDetail } from '../hooks/useNovelDetail';
import { ChapterListCard } from './ChapterListCard';
import { MergedChapterListCard } from './MergedChapterListCard';
import { NovelExportCard } from './NovelExportCard';
import { NovelHeader } from './NovelHeader';

type NovelTab = 'chapters' | 'merged' | 'export';

interface NovelViewProps {
  novelId: string;
  onBack: () => void;
  onOpenChapter: (chapterId: string) => void;
  onOpenMergedChapter: (mergedId: string) => void;
  onNotify: (msg: string) => void;
}

export function NovelView({
  novelId,
  onBack,
  onOpenChapter,
  onOpenMergedChapter,
  onNotify,
}: NovelViewProps) {
  const { setNovelAiOverride } = useAppOutletContext();
  const detail = useNovelDetail({ novelId, onNotify });
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const [addToLibraryOpen, setAddToLibraryOpen] = useState(false);
  const [hasCustomAiSettings, setHasCustomAiSettings] = useState(false);

  useEffect(() => {
    setNovelAiOverride({
      novelId,
      novelTitle: detail.novel?.title,
      hasOverride: hasCustomAiSettings,
      onSaved: () => {
        api
          .getNovelParaphraseSettings(novelId)
          .then((res) => setHasCustomAiSettings(Boolean(res.has_override)))
          .catch(() => {});
      },
    });
    return () => setNovelAiOverride(null);
  }, [novelId, detail.novel?.title, hasCustomAiSettings, setNovelAiOverride]);
  const [activeTab, setActiveTab] = useState<NovelTab>('chapters');

  useEffect(() => {
    let cancelled = false;
    api
      .getNovelParaphraseSettings(novelId)
      .then((res) => {
        if (!cancelled) setHasCustomAiSettings(Boolean(res.has_override));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [novelId]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 960px)');
    const handleChange = (e: MediaQueryListEvent | MediaQueryList) => {
      if (e.matches) {
        setActiveTab((prev) => (prev === 'export' ? 'chapters' : prev));
      }
    };
    handleChange(mq);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  if (detail.loading && !detail.novel) {
    return (
      <div className="container stack" style={{ gap: 18 }}>
        <div className="novel-action-bar">
          <button type="button" className="btn btn-sm" onClick={onBack}>
            <ArrowLeft size={14} /> Novels
          </button>
        </div>
        <div className="card novel-skeleton-header">
          <div className="novel-skeleton-cover" />
          <div className="stack" style={{ flex: 1, gap: 10 }}>
            <div className="novel-skeleton-line" style={{ width: '58%', height: 24 }} />
            <div className="novel-skeleton-line" style={{ width: '32%', height: 14 }} />
            <div className="novel-skeleton-line" style={{ width: '92%', height: 14 }} />
            <div className="novel-skeleton-line" style={{ width: '76%', height: 14 }} />
          </div>
        </div>
        <div className="card stack" style={{ gap: 10 }}>
          <div className="novel-skeleton-line" style={{ width: '30%', height: 18 }} />
          <div className="novel-skeleton-line" style={{ width: '100%', height: 40 }} />
          <div className="novel-skeleton-line" style={{ width: '100%', height: 40 }} />
          <div className="novel-skeleton-line" style={{ width: '100%', height: 40 }} />
        </div>
      </div>
    );
  }

  if (detail.error || !detail.novel) {
    return (
      <div className="container stack">
        <button
          type="button"
          className="btn btn-sm"
          style={{ width: 'fit-content' }}
          onClick={onBack}
        >
          <ArrowLeft size={14} /> Back to Novels
        </button>
        <div className="card" style={{ color: 'var(--danger)' }}>
          {detail.error || 'Novel not found'}
        </div>
      </div>
    );
  }

  const termCount = Object.keys(detail.glossary).length;
  const availableArtifactCount = detail.artifacts.filter((a) => a.is_available).length;
  const isExporting = Boolean(detail.exportJob && !detail.exportJob.is_done);

  return (
    <div className="container stack novel-page" style={{ gap: 18 }}>
      <div className="novel-action-bar">
        <button type="button" className="btn btn-sm" onClick={onBack}>
          <ArrowLeft size={14} />
          <span>Novels</span>
        </button>

        <div className="novel-action-group">
          <div className="row" style={{ gap: 6 }}>
            <Globe size={14} className="muted" aria-hidden="true" />
            <select
              className="input"
              aria-label="Novel display language"
              style={{ height: 32, padding: '0 8px', fontSize: 12.5, width: 'auto' }}
              value={detail.displayLanguage ?? ''}
              onChange={(e) =>
                detail.handleChangeDisplayLanguage(e.target.value || null)
              }
            >
              <option value="">Original</option>
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                  {detail.availableLanguages.includes(opt.code) ? ' ✓' : ''}
                </option>
              ))}
            </select>
            {detail.displayLanguage && (
              <button
                type="button"
                className="btn btn-sm"
                disabled={detail.isTranslatingNovel}
                onClick={() => void detail.handleTranslateNovelInfo()}
                title="Translate novel title and synopsis into the selected language"
              >
                {detail.isTranslatingNovel ? (
                  <Loader2 size={13} className="spin" />
                ) : (
                  <Globe size={13} />
                )}
                <span className="hide-mobile">
                  {detail.isTranslatingNovel ? 'Translating...' : 'Translate Info'}
                </span>
              </button>
            )}
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setAddToLibraryOpen(true)}
            title="Add this novel to one of your libraries"
          >
            <FolderPlus size={14} />
            <span className="hide-mobile">Add to Library</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setAiSettingsOpen(true)}
            title="Configure AI Editor settings specifically for this novel"
          >
            <Sparkles
              size={14}
              style={hasCustomAiSettings ? { color: 'var(--accent)' } : undefined}
            />
            <span>AI Settings</span>
            {hasCustomAiSettings && (
              <span className="novel-status-dot" aria-label="Custom override active" />
            )}
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => detail.setGlossaryOpen(true)}
          >
            <Languages size={14} />
            <span>Glossary ({termCount})</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => void detail.loadAll(detail.offset)}
            disabled={detail.loading}
            title="Refresh novel details and chapters"
          >
            <RefreshCw size={14} className={detail.loading ? 'spin' : undefined} />
            <span className="hide-mobile">Refresh</span>
          </button>
        </div>
      </div>

      <NovelHeader
        novel={detail.novel}
        readingProgress={detail.readingProgress}
        firstChapter={detail.firstChapter}
        firstMergedChapter={detail.firstMergedChapter}
        onOpenChapter={onOpenChapter}
        onOpenMergedChapter={onOpenMergedChapter}
      />

      <div className="novel-workspace">
        <div className="novel-main-col">
          <div className="novel-tabs" role="tablist" aria-label="Novel sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chapters'}
              className={`novel-tab${activeTab === 'chapters' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('chapters')}
            >
              <BookOpen size={14} />
              <span>Chapters</span>
              <span className="novel-tab-badge">
                {detail.chapterTotal.toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'merged'}
              className={`novel-tab${activeTab === 'merged' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('merged')}
            >
              <GitMerge size={14} />
              <span>Merged</span>
              <span className="novel-tab-badge">
                {detail.mergedTotal.toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'export'}
              className={`novel-tab novel-tab-mobile-only${
                activeTab === 'export' ? ' is-active' : ''
              }`}
              onClick={() => setActiveTab('export')}
            >
              <BookDown size={14} />
              <span>Export</span>
              {(availableArtifactCount > 0 || isExporting) && (
                <span className="novel-tab-badge">
                  {isExporting ? '…' : availableArtifactCount}
                </span>
              )}
            </button>
          </div>

          {activeTab === 'chapters' && (
            <ChapterListCard
              chapters={detail.chapters}
              chapterTotal={detail.chapterTotal}
              offset={detail.offset}
              fetchFrom={detail.fetchFrom}
              fetchTo={detail.fetchTo}
              fetchChaptersJob={detail.fetchChaptersJob}
              startingBatchFetch={detail.startingBatchFetch}
              onFetchFromChange={detail.setFetchFrom}
              onFetchToChange={detail.setFetchTo}
              onFetchRange={() => void detail.handleFetchRange()}
              onPrevPage={() =>
                detail.setOffset((o) => Math.max(0, o - NOVEL_CHAPTER_PAGE_SIZE))
              }
              onNextPage={() =>
                detail.setOffset((o) => o + NOVEL_CHAPTER_PAGE_SIZE)
              }
              onJumpToOffset={(nextOffset) => detail.setOffset(nextOffset)}
              onOpenChapter={onOpenChapter}
              copyingChapterId={detail.copyingChapterId}
              copiedChapterId={detail.copiedChapterId}
              onCopyChapter={(ch) => void detail.handleCopyChapter(ch)}
            />
          )}

          {activeTab === 'merged' && (
            <MergedChapterListCard
              mergedChapters={detail.mergedChapters}
              mergedTotal={detail.mergedTotal}
              mergedOffset={detail.mergedOffset}
              rawChapterTotal={detail.chapterTotal}
              mergeFrom={detail.mergeFrom}
              mergeTo={detail.mergeTo}
              preview={detail.mergePreview}
              previewing={detail.previewingMerge}
              applying={detail.applyingMerge}
              clearing={detail.clearingMerge}
              onMergeFromChange={detail.setMergeFrom}
              onMergeToChange={detail.setMergeTo}
              onPreview={() => void detail.handlePreviewMerge()}
              onApply={() => void detail.handleApplyMerge()}
              onDismissPreview={() => detail.setMergePreview(null)}
              onClear={() => void detail.handleClearMerged()}
              onPrevPage={() =>
                detail.setMergedOffset((o) =>
                  Math.max(0, o - NOVEL_CHAPTER_PAGE_SIZE),
                )
              }
              onNextPage={() =>
                detail.setMergedOffset((o) => o + NOVEL_CHAPTER_PAGE_SIZE)
              }
              onJumpToOffset={(nextOffset) => detail.setMergedOffset(nextOffset)}
              onOpenMergedChapter={onOpenMergedChapter}
              copyingChapterId={detail.copyingChapterId}
              copiedChapterId={detail.copiedChapterId}
              onCopyMergedChapter={(ch) => void detail.handleCopyMergedChapter(ch)}
            />
          )}
        </div>

        <aside
          className={`novel-sidebar-col${
            activeTab === 'export' ? ' is-mobile-active' : ''
          }`}
        >
          <NovelExportCard
            formats={detail.formats}
            selectedFormat={detail.selectedFormat}
            useParaphrased={detail.useParaphrased}
            exportLanguage={detail.exportLanguage}
            availableLanguages={detail.availableLanguages}
            exportJob={detail.exportJob}
            artifacts={detail.artifacts}
            onFormatChange={detail.setSelectedFormat}
            onUseParaphrasedChange={detail.setUseParaphrased}
            onExportLanguageChange={detail.setExportLanguage}
            onExport={() => void detail.handleExport()}
          />
        </aside>
      </div>

      {detail.glossaryOpen && (
        <GlossaryDrawer
          novelId={novelId}
          novelTitle={detail.novel.title}
          novelDomain={detail.novel.domain}
          language={detail.glossaryLang}
          terms={detail.glossary}
          saving={detail.savingGlossary}
          onSave={detail.handleSaveGlossary}
          onNotify={onNotify}
          onClose={() => detail.setGlossaryOpen(false)}
        />
      )}

      {addToLibraryOpen && (
        <AddToLibraryModal
          novelId={novelId}
          novelTitle={detail.novel.title}
          onNotify={onNotify}
          onClose={() => setAddToLibraryOpen(false)}
        />
      )}

      {aiSettingsOpen && (
        <AiSettingsModal
          novelId={novelId}
          novelTitle={detail.novel.title}
          onClose={() => setAiSettingsOpen(false)}
          onNotify={onNotify}
          onSaved={(saved) => setHasCustomAiSettings(Boolean(saved.has_override))}
        />
      )}
    </div>
  );
}
