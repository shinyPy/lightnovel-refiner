import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/api';
import type { SourceItem } from '@/types';
import { getErrorMessage } from '@/utils/errors';

export type SourceStatusFilter = 'active' | 'disabled' | 'all';
export type SourceSort = 'novels' | 'domain' | 'language';

export function useSources() {
  const [sources, setSources] = useState<SourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState<string>('all');
  const [status, setStatus] = useState<SourceStatusFilter>('active');
  const [sortBy, setSortBy] = useState<SourceSort>('novels');
  const [onlyMtl, setOnlyMtl] = useState(false);
  const [onlyManga, setOnlyManga] = useState(false);
  const [onlySearch, setOnlySearch] = useState(false);
  const [onlyLogin, setOnlyLogin] = useState(false);

  const loadSources = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await api.listCrawlerSources(false);
      setSources(items);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load crawler sources'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  const stats = useMemo(() => {
    let active = 0;
    let disabled = 0;
    const langs = new Map<string, number>();
    for (const s of sources) {
      if (s.is_disabled) disabled += 1;
      else active += 1;
      const code = (s.language || 'en').toLowerCase();
      langs.set(code, (langs.get(code) || 0) + 1);
    }
    const languageList = Array.from(langs.entries()).sort((a, b) => b[1] - a[1]);
    return { total: sources.length, active, disabled, languageList };
  }, [sources]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = sources.filter((s) => {
      if (status === 'active' && s.is_disabled) return false;
      if (status === 'disabled' && !s.is_disabled) return false;
      if (language !== 'all' && (s.language || '').toLowerCase() !== language) {
        return false;
      }
      if (onlyMtl && !s.has_mtl) return false;
      if (onlyManga && !s.has_manga) return false;
      if (onlySearch && !s.can_search) return false;
      if (onlyLogin && !s.can_login) return false;
      if (q) {
        const hay = `${s.domain} ${s.url} ${s.language} ${s.disable_reason || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'novels') {
        if (b.total_novels !== a.total_novels) {
          return b.total_novels - a.total_novels;
        }
        return a.domain.localeCompare(b.domain);
      }
      if (sortBy === 'language') {
        const langCmp = (a.language || '').localeCompare(b.language || '');
        return langCmp !== 0 ? langCmp : a.domain.localeCompare(b.domain);
      }
      return a.domain.localeCompare(b.domain);
    });
  }, [sources, search, language, status, sortBy, onlyMtl, onlyManga, onlySearch, onlyLogin]);

  function clearFilters() {
    setSearch('');
    setLanguage('all');
    setStatus('active');
    setOnlyMtl(false);
    setOnlyManga(false);
    setOnlySearch(false);
    setOnlyLogin(false);
  }

  return {
    sources,
    filtered,
    stats,
    loading,
    error,
    search,
    setSearch,
    language,
    setLanguage,
    status,
    setStatus,
    sortBy,
    setSortBy,
    onlyMtl,
    setOnlyMtl,
    onlyManga,
    setOnlyManga,
    onlySearch,
    setOnlySearch,
    onlyLogin,
    setOnlyLogin,
    loadSources,
    clearFilters,
  };
}
