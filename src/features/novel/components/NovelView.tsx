import { ArrowLeft, Languages, RefreshCw } from 'lucide-react';
import { GlossaryDrawer } from '@/features/glossary/components/GlossaryDrawer';
import { NOVEL_CHAPTER_PAGE_SIZE, useNovelDetail } from '../hooks/useNovelDetail';
import { ChapterListCard } from './ChapterListCard';
import { NovelExportCard } from './NovelExportCard';
import { NovelHeader } from './NovelHeader';

interface NovelViewProps {
  novelId: string;
  onBack: () => void;
  onOpenChapter: (chapterId: string) => void;
  onNotify: (msg: string) => void;
}

export function NovelView({
  novelId,
  onBack,
  onOpenChapter,
  onNotify,
}: NovelViewProps) {
  const detail = useNovelDetail({ novelId, onNotify });

  if (detail.loading && !detail.novel) {
    return (
      <div className="container muted" style={{ padding: 48, textAlign: 'center' }}>
        Loading novel...
      </div>
    );
  }

  if (detail.error || !detail.novel) {
    return (
      <div className="container stack">
        <button className="btn btn-sm" style={{ width: 'fit-content' }} onClick={onBack}>
          <ArrowLeft size={14} /> Back to Library
        </button>
        <div style={{ color: 'var(--danger)' }}>{detail.error || 'Novel not found'}</div>
      </div>
    );
  }

  const termCount = Object.keys(detail.glossary).length;

  return (
    <div className="container stack" style={{ gap: 20 }}>
      <div className="row-between">
        <button className="btn btn-sm" onClick={onBack}>
          <ArrowLeft size={14} /> Library
        </button>
        <div className="row">
          <button className="btn btn-sm" onClick={() => detail.setGlossaryOpen(true)}>
            <Languages size={14} />
            Glossary ({termCount})
          </button>
          <button className="btn btn-sm" onClick={() => void detail.loadAll(detail.offset)}>
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      <NovelHeader
        novel={detail.novel}
        firstChapter={detail.chapters[0]}
        onOpenChapter={onOpenChapter}
      />

      <NovelExportCard
        formats={detail.formats}
        selectedFormat={detail.selectedFormat}
        useParaphrased={detail.useParaphrased}
        exportJob={detail.exportJob}
        artifacts={detail.artifacts}
        onFormatChange={detail.setSelectedFormat}
        onUseParaphrasedChange={detail.setUseParaphrased}
        onExport={() => void detail.handleExport()}
      />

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
        onNextPage={() => detail.setOffset((o) => o + NOVEL_CHAPTER_PAGE_SIZE)}
        onOpenChapter={onOpenChapter}
      />

      {detail.glossaryOpen && (
        <GlossaryDrawer
          language={detail.glossaryLang}
          terms={detail.glossary}
          saving={detail.savingGlossary}
          onSave={detail.handleSaveGlossary}
          onClose={() => detail.setGlossaryOpen(false)}
        />
      )}
    </div>
  );
}
