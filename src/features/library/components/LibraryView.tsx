import { RefreshCw, Search } from 'lucide-react';
import { useLibrary } from '../hooks/useLibrary';
import { CrawlNovelForm } from './CrawlNovelForm';
import { NovelCard } from './NovelCard';

interface LibraryViewProps {
  onSelectNovel: (novelId: string) => void;
  onNotify: (msg: string) => void;
}

export function LibraryView({ onSelectNovel, onNotify }: LibraryViewProps) {
  const library = useLibrary(onNotify);

  return (
    <div className="container stack" style={{ gap: 20 }}>
      <CrawlNovelForm
        crawlUrl={library.crawlUrl}
        crawlMode={library.crawlMode}
        customFrom={library.customFrom}
        customTo={library.customTo}
        isBusy={library.isBusy}
        crawlingJob={library.crawlingJob}
        chapterBatchJob={library.chapterBatchJob}
        onCrawlUrlChange={library.setCrawlUrl}
        onCrawlModeChange={library.setCrawlMode}
        onCustomFromChange={library.setCustomFrom}
        onCustomToChange={library.setCustomTo}
        onSubmit={library.handleCrawl}
      />

      <div className="library-filter-row">
        <div className="row library-search">
          <Search size={16} className="muted" />
          <input
            className="input"
            placeholder="Search library..."
            value={library.search}
            onChange={(e) => library.setSearch(e.target.value)}
          />
        </div>
        <div className="row-between" style={{ gap: 10 }}>
          <span className="muted">{library.total} novels</span>
          <button
            className="btn btn-sm"
            onClick={() => void library.loadNovels(library.search)}
          >
            <RefreshCw size={13} />
            Refresh
          </button>
        </div>
      </div>

      {library.error && (
        <div style={{ color: 'var(--danger)', fontSize: 13.5 }}>{library.error}</div>
      )}

      {library.loading ? (
        <div className="muted" style={{ padding: 40, textAlign: 'center' }}>
          Loading library...
        </div>
      ) : library.novels.length === 0 ? (
        <div className="card muted" style={{ padding: 40, textAlign: 'center' }}>
          No novels found. Paste a URL above to crawl your first novel.
        </div>
      ) : (
        <div className="novel-grid">
          {library.novels.map((novel) => (
            <NovelCard key={novel.id} novel={novel} onSelect={onSelectNovel} />
          ))}
        </div>
      )}
    </div>
  );
}
