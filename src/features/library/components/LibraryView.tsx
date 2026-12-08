import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpDown,
  Book,
  BookOpen,
  LayoutGrid,
  List,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { staticUrl } from '@/api';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ROUTES } from '@/routes';
import { useLibrary } from '../hooks/useLibrary';
import type { LibrarySort, LibraryViewMode } from '../library.types';
import { CrawlNovelForm, CrawlProgressBanner } from './CrawlNovelForm';
import { NovelCard } from './NovelCard';

interface LibraryViewProps {
  onNotify: (msg: string) => void;
}

const SKELETON_ITEMS = Array.from({ length: 8 }, (_, idx) => idx);

function LibrarySkeleton({ viewMode }: { viewMode: LibraryViewMode }) {
  if (viewMode === 'list') {
    return (
      <div className="library-list" aria-busy="true" aria-label="Loading library">
        {SKELETON_ITEMS.slice(0, 5).map((item) => (
          <div key={item} className="library-list-card novel-skeleton-card">
            <div className="library-list-thumb novel-skeleton-block" />
            <div className="library-list-body" style={{ gap: 8 }}>
              <div className="novel-skeleton-line" style={{ width: '62%', height: 16 }} />
              <div className="novel-skeleton-line" style={{ width: '34%', height: 12 }} />
              <div className="novel-skeleton-line" style={{ width: '48%', height: 20 }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="novel-grid" aria-busy="true" aria-label="Loading library">
      {SKELETON_ITEMS.map((item) => (
        <div key={item} className="novel-card novel-skeleton-card">
          <div className="novel-cover novel-skeleton-block" />
          <div className="novel-card-body" style={{ gap: 8 }}>
            <div className="novel-skeleton-line" style={{ width: '86%', height: 15 }} />
            <div className="novel-skeleton-line" style={{ width: '54%', height: 12 }} />
            <div className="novel-skeleton-line" style={{ width: '45%', height: 18 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function LibraryView({ onNotify }: LibraryViewProps) {
  const library = useLibrary(onNotify);
  const [crawlOpen, setCrawlOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const showCrawlForm =
    crawlOpen || (!library.loading && library.total === 0 && !library.search);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const hasActiveFilter =
    Boolean(library.search.trim()) || library.selectedDomain !== 'all';

  return (
    <div className="container library-page stack">
      <div className="library-header">
        <div className="library-header-title-group">
          <h1 className="library-title">Library</h1>
          <span className="pill library-count-pill">
            {library.total.toLocaleString()} {library.total === 1 ? 'novel' : 'novels'}
          </span>
        </div>

        <div className="library-header-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              void library.loadNovels(library.search);
              void library.loadContinueReading();
            }}
            disabled={library.loading}
            title="Refresh library"
            aria-label="Refresh library"
          >
            <RefreshCw size={14} className={library.loading ? 'spin' : undefined} />
            <span className="hide-mobile">Refresh</span>
          </button>

          <button
            type="button"
            className={`btn btn-sm ${showCrawlForm ? 'is-active-toggle' : 'btn-primary'}`}
            onClick={() => setCrawlOpen((open) => !open)}
            aria-expanded={showCrawlForm}
          >
            {showCrawlForm ? <X size={14} /> : <Plus size={14} />}
            <span>{showCrawlForm ? 'Close' : 'Add Novel'}</span>
          </button>
        </div>
      </div>

      <CrawlProgressBanner
        crawlingJob={library.crawlingJob}
        chapterBatchJob={library.chapterBatchJob}
      />

      {showCrawlForm && (
        <CrawlNovelForm
          crawlUrl={library.crawlUrl}
          crawlMode={library.crawlMode}
          customFrom={library.customFrom}
          customTo={library.customTo}
          isBusy={library.isBusy}
          onCrawlUrlChange={library.setCrawlUrl}
          onCrawlModeChange={library.setCrawlMode}
          onCustomFromChange={library.setCustomFrom}
          onCustomToChange={library.setCustomTo}
          onSubmit={library.handleCrawl}
          onClose={
            library.total > 0 || Boolean(library.search)
              ? () => setCrawlOpen(false)
              : undefined
          }
        />
      )}

      {!hasActiveFilter && library.continueReading.length > 0 && (
        <section
          className="continue-reading-section"
          aria-label="Continue reading"
        >
          <div className="continue-reading-header">
            <h2 className="continue-reading-title">Continue Reading</h2>
          </div>
          <div className="continue-reading-grid">
            {library.continueReading.slice(0, 4).map((entry) => {
              const cover = entry.novel.cover_available
                ? staticUrl(entry.novel.cover_file)
                : null;
              const pct = Math.round(
                Math.min(100, Math.max(0, entry.scroll_percent * 100)),
              );
              const chapterHref = entry.is_merged
                ? ROUTES.mergedChapter(entry.chapter_id)
                : ROUTES.chapter(entry.chapter_id);
              const chapterLabel = entry.chapter_serial != null
                ? entry.is_merged
                  ? `Merged #${entry.chapter_serial}`
                  : `Chapter ${entry.chapter_serial}`
                : entry.is_merged
                  ? 'Merged Chapter'
                  : 'Chapter';

              return (
                <div key={entry.novel_id} className="continue-reading-card">
                  <Link
                    to={ROUTES.novel(entry.novel_id)}
                    className="continue-reading-cover-link"
                    title={entry.novel.title}
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt={entry.novel.title}
                        className="continue-reading-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="continue-reading-cover novel-cover-placeholder">
                        <Book size={18} />
                      </div>
                    )}
                  </Link>

                  <div className="continue-reading-body">
                    <Link
                      to={ROUTES.novel(entry.novel_id)}
                      className="continue-reading-novel-title"
                    >
                      {entry.novel.title}
                    </Link>
                    <div className="continue-reading-meta muted">
                      <span>{chapterLabel}</span>
                      {pct > 0 && <span> · {pct}%</span>}
                    </div>
                    <div
                      className="continue-reading-track"
                      aria-hidden="true"
                    >
                      <div
                        className="continue-reading-fill"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                    <Link
                      to={chapterHref}
                      className="btn btn-primary btn-xs continue-reading-btn"
                    >
                      <Play size={11} />
                      <span>Continue Reading</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="library-toolbar">
        <div className="input-with-icons library-search">
          <Search size={15} className="input-leading-icon" aria-hidden="true" />
          <input
            ref={searchInputRef}
            className="input input-has-leading input-has-trailing"
            type="search"
            placeholder="Search titles, authors, or domains..."
            aria-label="Search library"
            value={library.search}
            onChange={(e) => library.setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                if (library.search) {
                  library.setSearch('');
                } else {
                  searchInputRef.current?.blur();
                }
              }
            }}
          />
          {library.search ? (
            <button
              type="button"
              className="input-action-btn"
              onClick={() => {
                library.setSearch('');
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
              title="Clear search"
            >
              <X size={14} />
            </button>
          ) : (
            <kbd className="library-search-kbd hide-mobile" aria-hidden="true">
              /
            </kbd>
          )}
        </div>

        <div className="library-toolbar-controls">
          <label className="library-sort-wrap">
            <ArrowUpDown size={13} className="muted" aria-hidden="true" />
            <span className="sr-only">Sort novels</span>
            <select
              className="library-sort-select"
              value={library.sortBy}
              onChange={(e) => library.setSortBy(e.target.value as LibrarySort)}
              aria-label="Sort novels"
            >
              <option value="updated">Recently updated</option>
              <option value="recent_read">Recently read</option>
              <option value="title">Title (A–Z)</option>
              <option value="chapters">Most chapters</option>
            </select>
          </label>

          <div className="segmented library-view-toggle" role="group" aria-label="View layout">
            <button
              type="button"
              className={library.viewMode === 'grid' ? 'active' : ''}
              onClick={() => library.setViewMode('grid')}
              aria-pressed={library.viewMode === 'grid'}
              title="Grid view"
              aria-label="Grid view"
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              className={library.viewMode === 'list' ? 'active' : ''}
              onClick={() => library.setViewMode('list')}
              aria-pressed={library.viewMode === 'list'}
              title="List view"
              aria-label="List view"
            >
              <List size={15} />
            </button>
          </div>
        </div>
      </div>

      {library.domains.length > 1 && (
        <div className="library-domain-strip" role="group" aria-label="Filter by source">
          <button
            type="button"
            className={`library-domain-chip${
              library.selectedDomain === 'all' ? ' is-active' : ''
            }`}
            onClick={() => library.setSelectedDomain('all')}
            aria-pressed={library.selectedDomain === 'all'}
          >
            <span>All sources</span>
            <span className="library-domain-chip-count">{library.novels.length}</span>
          </button>
          {library.domains.map(({ domain, count }) => (
            <button
              key={domain}
              type="button"
              className={`library-domain-chip${
                library.selectedDomain === domain ? ' is-active' : ''
              }`}
              onClick={() => library.setSelectedDomain(domain)}
              aria-pressed={library.selectedDomain === domain}
            >
              <span>{domain}</span>
              <span className="library-domain-chip-count">{count}</span>
            </button>
          ))}
        </div>
      )}

      {library.error && (
        <div className="library-error-wrap">
          <ErrorBanner message={library.error} />
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => void library.loadNovels(library.search)}
          >
            Retry
          </button>
        </div>
      )}

      {library.loading && library.novels.length === 0 ? (
        <LibrarySkeleton viewMode={library.viewMode} />
      ) : library.visibleNovels.length === 0 ? (
        <div className="card library-empty-state">
          <div className="library-empty-icon">
            <BookOpen size={24} />
          </div>
          {hasActiveFilter ? (
            <>
              <div className="library-empty-title">No matching novels</div>
              <div className="muted">
                No novels matched your current search or source filter.
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  library.setSearch('');
                  library.setSelectedDomain('all');
                }}
              >
                Clear filters
              </button>
            </>
          ) : (
            <>
              <div className="library-empty-title">Your library is empty</div>
              <div className="muted">
                Paste a novel URL above to crawl your first light novel.
              </div>
              {!showCrawlForm && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setCrawlOpen(true)}
                >
                  <Plus size={14} />
                  Add your first novel
                </button>
              )}
            </>
          )}
        </div>
      ) : (
        <>
          <div
            className={library.viewMode === 'list' ? 'library-list' : 'novel-grid'}
          >
            {library.visibleNovels.map((novel) => (
              <NovelCard
                key={novel.id}
                novel={novel}
                viewMode={library.viewMode}
                progress={library.progressByNovelId.get(novel.id)}
              />
            ))}
          </div>

          {(library.hasMore || library.novels.length > 0) && (
            <div className="library-footer">
              <span className="muted">
                Showing {library.visibleNovels.length.toLocaleString()} of{' '}
                {library.total.toLocaleString()}{' '}
                {library.total === 1 ? 'novel' : 'novels'}
              </span>
              {library.hasMore && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => void library.loadMoreNovels()}
                  disabled={library.loadingMore}
                >
                  {library.loadingMore && <Loader2 size={14} className="spin" />}
                  {library.loadingMore ? 'Loading more...' : 'Load more novels'}
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
