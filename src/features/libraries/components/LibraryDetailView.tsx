import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Globe,
  Loader2,
  Lock,
  Pencil,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/api';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { NovelCard } from '@/features/library/components/NovelCard';
import type { Novel, User, UserLibrary } from '@/types';
import { getErrorMessage } from '@/utils/errors';
import { LibraryFormModal } from './LibraryFormModal';

interface LibraryDetailViewProps {
  libraryId: string;
  user: User;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

const PAGE_SIZE = 48;

export function LibraryDetailView({
  libraryId,
  user,
  onBack,
  onNotify,
}: LibraryDetailViewProps) {
  const [library, setLibrary] = useState<UserLibrary | null>(null);
  const [novels, setNovels] = useState<Novel[]>([]);
  const [total, setTotal] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [lib, novelsPage, favIds] = await Promise.all([
        api.getLibrary(libraryId),
        api.listLibraryNovels(libraryId, 0, PAGE_SIZE),
        api.listFavoriteLibraryIds().catch(() => [] as string[]),
      ]);
      setLibrary(lib);
      setNovels(novelsPage.items);
      setTotal(novelsPage.total);
      setIsFavorite(favIds.includes(lib.id));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load library'));
    } finally {
      setLoading(false);
    }
  }, [libraryId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleLoadMore() {
    if (loading || loadingMore || novels.length >= total) return;
    setLoadingMore(true);
    try {
      const page = await api.listLibraryNovels(libraryId, novels.length, PAGE_SIZE);
      setNovels((prev) => {
        const seen = new Set(prev.map((n) => n.id));
        return [...prev, ...page.items.filter((n) => !seen.has(n.id))];
      });
      setTotal(page.total);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to load more novels'));
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleToggleFavorite() {
    if (!library) return;
    try {
      if (isFavorite) {
        await api.unfavoriteLibrary(library.id);
        setIsFavorite(false);
        onNotify(`Removed "${library.name}" from favorites`);
      } else {
        await api.favoriteLibrary(library.id);
        setIsFavorite(true);
        onNotify(`Favorited "${library.name}"`);
      }
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to update favorite'));
    }
  }

  async function handleRemoveNovel(novel: Novel) {
    if (!library) return;
    try {
      await api.removeNovelFromLibrary(library.id, novel.id);
      setNovels((prev) => prev.filter((n) => n.id !== novel.id));
      setTotal((prev) => Math.max(0, prev - 1));
      onNotify(`Removed "${novel.title}" from "${library.name}"`);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to remove novel'));
    }
  }

  async function handleDeleteLibrary() {
    if (!library) return;
    if (!window.confirm(`Delete library "${library.name}"?`)) return;
    try {
      await api.deleteLibrary(library.id);
      onNotify(`Deleted library "${library.name}"`);
      onBack();
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to delete library'));
    }
  }

  if (loading && !library) {
    return (
      <div className="container stack" style={{ paddingTop: 24 }}>
        <div className="app-loading-state">
          <Loader2 size={18} className="spin" />
          <span>Loading library...</span>
        </div>
      </div>
    );
  }

  if (error || !library) {
    return (
      <div className="container stack" style={{ gap: 14 }}>
        <button
          type="button"
          className="btn btn-sm"
          style={{ width: 'fit-content' }}
          onClick={onBack}
        >
          <ArrowLeft size={14} /> Libraries
        </button>
        <ErrorBanner message={error || 'Library not found'} />
      </div>
    );
  }

  const isOwner = library.user_id === user.id || user.role === 'admin';

  return (
    <div className="container stack page-shell" style={{ gap: 16 }}>
      <div className="novel-action-bar">
        <button type="button" className="btn btn-sm" onClick={onBack}>
          <ArrowLeft size={14} />
          <span>Libraries</span>
        </button>

        <div className="novel-action-group">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => void handleToggleFavorite()}
            style={isFavorite ? { color: 'var(--accent)' } : undefined}
          >
            <Star size={14} fill={isFavorite ? 'currentColor' : 'none'} />
            <span>{isFavorite ? 'Favorited' : 'Favorite'}</span>
          </button>
          {isOwner && (
            <>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setEditOpen(true)}
              >
                <Pencil size={14} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                className="btn btn-sm"
                style={{ color: 'var(--danger)' }}
                onClick={() => void handleDeleteLibrary()}
              >
                <Trash2 size={14} />
                <span className="hide-mobile">Delete</span>
              </button>
            </>
          )}
        </div>
      </div>

      <section className="card stack" style={{ gap: 8 }}>
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <h1 style={{ margin: 0, fontSize: 22 }}>{library.name}</h1>
          <span className="pill">
            {library.is_public ? <Globe size={11} /> : <Lock size={11} />}
            {library.is_public ? 'Public' : 'Private'}
          </span>
          <span className="pill">
            {total.toLocaleString()} {total === 1 ? 'novel' : 'novels'}
          </span>
        </div>
        {library.description && (
          <p className="muted" style={{ margin: 0, lineHeight: 1.55 }}>
            {library.description}
          </p>
        )}
      </section>

      {novels.length === 0 ? (
        <div className="card stack" style={{ alignItems: 'center', padding: 36, textAlign: 'center', gap: 8 }}>
          <BookOpen size={26} className="muted" />
          <div style={{ fontWeight: 600 }}>No novels in this library yet</div>
          <div className="muted" style={{ fontSize: 13 }}>
            Open any novel and click <strong>Add to Library</strong> to add it here.
          </div>
        </div>
      ) : (
        <>
          <div className="novel-grid">
            {novels.map((novel) => (
              <div key={novel.id} className="library-novel-slot">
                <NovelCard novel={novel} viewMode="grid" />
                {isOwner && (
                  <button
                    type="button"
                    className="library-novel-remove-btn"
                    title={`Remove "${novel.title}" from ${library.name}`}
                    aria-label={`Remove ${novel.title} from library`}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      void handleRemoveNovel(novel);
                    }}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {novels.length < total && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn"
                disabled={loadingMore}
                onClick={() => void handleLoadMore()}
              >
                {loadingMore ? (
                  <>
                    <Loader2 size={14} className="spin" />
                    Loading...
                  </>
                ) : (
                  `Load More (${novels.length} / ${total})`
                )}
              </button>
            </div>
          )}
        </>
      )}

      {editOpen && (
        <LibraryFormModal
          initial={library}
          onSubmit={async (values) => {
            const updated = await api.updateLibrary(library.id, values);
            setLibrary(updated);
            onNotify(`Updated "${updated.name}"`);
          }}
          onClose={() => setEditOpen(false)}
        />
      )}
    </div>
  );
}
