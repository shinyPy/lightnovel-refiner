import { useCallback, useEffect, useState } from 'react';
import { api } from '@/api';
import type {
  LibraryCreatePayload,
  LibraryUpdatePayload,
  UserLibrary,
} from '@/types';
import { getErrorMessage } from '@/utils/errors';

export type LibrariesTab = 'my' | 'favorites' | 'public';

const PAGE_SIZE = 24;

export function useLibraries(onNotify: (msg: string) => void) {
  const [tab, setTab] = useState<LibrariesTab>('my');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<UserLibrary[]>([]);
  const [total, setTotal] = useState(0);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFavorites = useCallback(async () => {
    try {
      const ids = await api.listFavoriteLibraryIds();
      setFavoriteIds(new Set(ids));
    } catch {
      // Non-fatal
    }
  }, []);

  const fetchTabPage = useCallback(
    async (activeTab: LibrariesTab, q: string, offset: number) => {
      if (activeTab === 'my') return api.listMyLibraries(q, offset, PAGE_SIZE);
      if (activeTab === 'favorites') {
        return api.listFavoriteLibraries(q, offset, PAGE_SIZE);
      }
      return api.listPublicLibraries(q, offset, PAGE_SIZE);
    },
    [],
  );

  const loadLibraries = useCallback(
    async (activeTab = tab, q = query) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchTabPage(activeTab, q.trim(), 0);
        setItems(res.items);
        setTotal(res.total);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load libraries'));
      } finally {
        setLoading(false);
      }
    },
    [tab, query, fetchTabPage],
  );

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || items.length >= total) return;
    setLoadingMore(true);
    try {
      const res = await fetchTabPage(tab, query.trim(), items.length);
      setItems((prev) => {
        const seen = new Set(prev.map((x) => x.id));
        return [...prev, ...res.items.filter((x) => !seen.has(x.id))];
      });
      setTotal(res.total);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to load more libraries'));
    } finally {
      setLoadingMore(false);
    }
  }, [loading, loadingMore, items.length, total, tab, query, fetchTabPage, onNotify]);

  useEffect(() => {
    void loadFavorites();
  }, [loadFavorites]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLibraries(tab, query);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [tab, query, loadLibraries]);

  async function createLibrary(payload: LibraryCreatePayload) {
    const created = await api.createLibrary(payload);
    onNotify(`Created library "${created.name}"`);
    if (tab === 'my' || (tab === 'public' && created.is_public)) {
      await loadLibraries(tab, query);
    }
    return created;
  }

  async function updateLibrary(libraryId: string, payload: LibraryUpdatePayload) {
    const updated = await api.updateLibrary(libraryId, payload);
    setItems((prev) => prev.map((x) => (x.id === libraryId ? updated : x)));
    onNotify(`Updated "${updated.name}"`);
    return updated;
  }

  async function deleteLibrary(lib: UserLibrary) {
    await api.deleteLibrary(lib.id);
    setItems((prev) => prev.filter((x) => x.id !== lib.id));
    setTotal((prev) => Math.max(0, prev - 1));
    onNotify(`Deleted library "${lib.name}"`);
  }

  async function toggleFavorite(lib: UserLibrary) {
    const isFav = favoriteIds.has(lib.id);
    try {
      if (isFav) {
        await api.unfavoriteLibrary(lib.id);
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          next.delete(lib.id);
          return next;
        });
        if (tab === 'favorites') {
          setItems((prev) => prev.filter((x) => x.id !== lib.id));
          setTotal((prev) => Math.max(0, prev - 1));
        }
        onNotify(`Removed "${lib.name}" from favorites`);
      } else {
        await api.favoriteLibrary(lib.id);
        setFavoriteIds((prev) => new Set(prev).add(lib.id));
        onNotify(`Favorited "${lib.name}"`);
      }
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to update favorite'));
    }
  }

  return {
    tab,
    setTab,
    query,
    setQuery,
    items,
    total,
    favoriteIds,
    loading,
    loadingMore,
    error,
    loadLibraries,
    loadMore,
    createLibrary,
    updateLibrary,
    deleteLibrary,
    toggleFavorite,
  };
}
