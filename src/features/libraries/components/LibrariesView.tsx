import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Globe,
  Library,
  Loader2,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { staticUrl } from '@/api';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ROUTES } from '@/routes';
import type { User, UserLibrary } from '@/types';
import { getErrorMessage } from '@/utils/errors';
import { useLibraries, type LibrariesTab } from '../hooks/useLibraries';
import { LibraryFormModal } from './LibraryFormModal';

interface LibrariesViewProps {
  user: User;
  onNotify: (msg: string) => void;
}

const TABS: { id: LibrariesTab; label: string }[] = [
  { id: 'my', label: 'My Libraries' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'public', label: 'Public' },
];

export function LibrariesView({ user, onNotify }: LibrariesViewProps) {
  const libs = useLibraries(onNotify);
  const [formTarget, setFormTarget] = useState<'new' | UserLibrary | null>(null);

  async function handleDelete(lib: UserLibrary) {
    if (!window.confirm(`Delete library "${lib.name}"? (Novels themselves will not be deleted.)`)) {
      return;
    }
    try {
      await libs.deleteLibrary(lib);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to delete library'));
    }
  }

  return (
    <div className="container stack page-shell" style={{ gap: 16 }}>
      <div className="library-header">
        <div className="library-header-title-group">
          <h1 className="library-title">Libraries</h1>
          <span className="pill library-count-pill">
            {libs.total.toLocaleString()} {libs.total === 1 ? 'library' : 'libraries'}
          </span>
        </div>

        <div className="library-header-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => void libs.loadLibraries()}
            disabled={libs.loading}
            title="Refresh libraries"
          >
            <RefreshCw size={14} className={libs.loading ? 'spin' : undefined} />
            <span className="hide-mobile">Refresh</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setFormTarget('new')}
          >
            <Plus size={14} />
            <span>New Library</span>
          </button>
        </div>
      </div>

      <div className="page-toolbar">
        <div className="segmented-tabs" role="tablist" aria-label="Library scope">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={libs.tab === t.id}
              className={`segmented-tab ${libs.tab === t.id ? 'active' : ''}`}
              onClick={() => libs.setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="search-input-wrap" style={{ flex: 1, minWidth: 200 }}>
          <Search size={15} className="muted" />
          <input
            className="input"
            placeholder="Search libraries..."
            value={libs.query}
            onChange={(e) => libs.setQuery(e.target.value)}
          />
          {libs.query && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => libs.setQuery('')}
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {libs.error && <ErrorBanner message={libs.error} />}

      {libs.loading ? (
        <div className="app-loading-state">
          <Loader2 size={18} className="spin" />
          <span>Loading libraries...</span>
        </div>
      ) : libs.items.length === 0 ? (
        <div className="card stack" style={{ alignItems: 'center', padding: 36, textAlign: 'center', gap: 10 }}>
          <Library size={28} className="muted" />
          <div style={{ fontWeight: 600 }}>
            {libs.tab === 'my'
              ? 'No libraries yet'
              : libs.tab === 'favorites'
                ? 'No favorite libraries yet'
                : 'No public libraries found'}
          </div>
          <div className="muted" style={{ fontSize: 13 }}>
            {libs.tab === 'my'
              ? 'Group your novels into custom shelves like Reading List, Fanfics, or Completed.'
              : 'Try another tab or clear your search filter.'}
          </div>
          {libs.tab === 'my' && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setFormTarget('new')}
            >
              <Plus size={14} />
              Create Library
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="libraries-grid">
            {libs.items.map((lib) => {
              const isOwner = lib.user_id === user.id || user.role === 'admin';
              const isFav = libs.favoriteIds.has(lib.id);
              const cover =
                lib.cover_available && lib.cover_file
                  ? staticUrl(lib.cover_file)
                  : null;
              return (
                <article key={lib.id} className="card library-collection-card">
                  <Link
                    to={ROUTES.libraryDetail(lib.id)}
                    className="library-collection-cover-link"
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt={lib.name}
                        className="library-collection-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="library-collection-cover library-collection-cover-placeholder">
                        <Library size={26} className="muted" />
                      </div>
                    )}
                  </Link>

                  <div className="library-collection-body">
                    <div className="row-between" style={{ gap: 8, alignItems: 'flex-start' }}>
                      <Link
                        to={ROUTES.libraryDetail(lib.id)}
                        className="library-collection-title"
                      >
                        {lib.name}
                      </Link>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => void libs.toggleFavorite(lib)}
                        title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                        aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                        style={isFav ? { color: 'var(--accent)' } : undefined}
                      >
                        <Star size={14} fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    {lib.description && (
                      <p className="muted library-collection-desc">{lib.description}</p>
                    )}

                    <div className="row-between" style={{ marginTop: 'auto', paddingTop: 6 }}>
                      <span className="pill" style={{ fontSize: 11 }}>
                        {lib.is_public ? <Globe size={10} /> : <Lock size={10} />}
                        {lib.is_public ? 'Public' : 'Private'}
                      </span>

                      {isOwner && (
                        <div className="row" style={{ gap: 4 }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            title="Edit library"
                            onClick={() => setFormTarget(lib)}
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ color: 'var(--danger)' }}
                            title="Delete library"
                            onClick={() => void handleDelete(lib)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {libs.items.length < libs.total && (
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 6 }}>
              <button
                type="button"
                className="btn"
                disabled={libs.loadingMore}
                onClick={() => void libs.loadMore()}
              >
                {libs.loadingMore ? (
                  <>
                    <Loader2 size={14} className="spin" />
                    Loading...
                  </>
                ) : (
                  `Load More (${libs.items.length} / ${libs.total})`
                )}
              </button>
            </div>
          )}
        </>
      )}

      {formTarget && (
        <LibraryFormModal
          initial={formTarget === 'new' ? null : formTarget}
          onSubmit={async (values) => {
            if (formTarget === 'new') {
              await libs.createLibrary(values);
            } else {
              await libs.updateLibrary(formTarget.id, values);
            }
          }}
          onClose={() => setFormTarget(null)}
        />
      )}
    </div>
  );
}
