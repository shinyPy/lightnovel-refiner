import { useState } from 'react';
import {
  AlertTriangle,
  Code2,
  ExternalLink,
  Globe,
  KeyRound,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import {
  useSources,
  type SourceSort,
  type SourceStatusFilter,
} from '../hooks/useSources';

const INITIAL_VISIBLE = 60;

export function SourcesView() {
  const src = useSources();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);

  const visibleItems = src.filtered.slice(0, visibleCount);
  const hasActiveFilter =
    Boolean(src.search.trim()) ||
    src.language !== 'all' ||
    src.status !== 'active' ||
    src.onlyMtl ||
    src.onlyManga ||
    src.onlySearch ||
    src.onlyLogin;

  return (
    <div className="container stack page-shell" style={{ gap: 16 }}>
      <div className="library-header">
        <div className="library-header-title-group">
          <h1 className="library-title">Crawler Sources</h1>
          <span className="pill library-count-pill">
            {src.filtered.length.toLocaleString()} / {src.stats.total.toLocaleString()}
          </span>
          <span className="pill hide-mobile">
            {src.stats.active.toLocaleString()} active
          </span>
          {src.stats.disabled > 0 && (
            <span className="pill hide-mobile">
              {src.stats.disabled.toLocaleString()} disabled
            </span>
          )}
        </div>

        <div className="library-header-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => void src.loadSources()}
            disabled={src.loading}
          >
            <RefreshCw size={14} className={src.loading ? 'spin' : undefined} />
            <span className="hide-mobile">Refresh</span>
          </button>
        </div>
      </div>

      <div className="stack" style={{ gap: 10 }}>
        <div className="page-toolbar">
          <div className="search-input-wrap" style={{ flex: 1, minWidth: 220 }}>
            <Search size={15} className="muted" />
            <input
              className="input"
              placeholder="Search domains, URLs, or language..."
              value={src.search}
              onChange={(e) => {
                src.setSearch(e.target.value);
                setVisibleCount(INITIAL_VISIBLE);
              }}
            />
            {src.search && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => src.setSearch('')}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <select
            className="input"
            style={{ width: 'auto', fontSize: 13 }}
            aria-label="Filter by status"
            value={src.status}
            onChange={(e) => {
              src.setStatus(e.target.value as SourceStatusFilter);
              setVisibleCount(INITIAL_VISIBLE);
            }}
          >
            <option value="active">Active ({src.stats.active})</option>
            <option value="disabled">Disabled ({src.stats.disabled})</option>
            <option value="all">All ({src.stats.total})</option>
          </select>

          <select
            className="input"
            style={{ width: 'auto', fontSize: 13 }}
            aria-label="Filter by language"
            value={src.language}
            onChange={(e) => {
              src.setLanguage(e.target.value);
              setVisibleCount(INITIAL_VISIBLE);
            }}
          >
            <option value="all">All languages ({src.stats.languageList.length})</option>
            {src.stats.languageList.map(([code, count]) => (
              <option key={code} value={code}>
                {code.toUpperCase()} ({count})
              </option>
            ))}
          </select>

          <select
            className="input"
            style={{ width: 'auto', fontSize: 13 }}
            aria-label="Sort sources"
            value={src.sortBy}
            onChange={(e) => src.setSortBy(e.target.value as SourceSort)}
          >
            <option value="novels">Sort: Most Novels</option>
            <option value="domain">Sort: Domain A–Z</option>
            <option value="language">Sort: Language</option>
          </select>
        </div>

        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${src.onlySearch ? 'btn-primary' : ''}`}
            onClick={() => {
              src.setOnlySearch((v) => !v);
              setVisibleCount(INITIAL_VISIBLE);
            }}
          >
            <Search size={12} />
            Searchable
          </button>
          <button
            type="button"
            className={`btn btn-sm ${src.onlyMtl ? 'btn-primary' : ''}`}
            onClick={() => {
              src.setOnlyMtl((v) => !v);
              setVisibleCount(INITIAL_VISIBLE);
            }}
          >
            <Sparkles size={12} />
            MTL
          </button>
          <button
            type="button"
            className={`btn btn-sm ${src.onlyManga ? 'btn-primary' : ''}`}
            onClick={() => {
              src.setOnlyManga((v) => !v);
              setVisibleCount(INITIAL_VISIBLE);
            }}
          >
            Manga
          </button>
          <button
            type="button"
            className={`btn btn-sm ${src.onlyLogin ? 'btn-primary' : ''}`}
            onClick={() => {
              src.setOnlyLogin((v) => !v);
              setVisibleCount(INITIAL_VISIBLE);
            }}
          >
            <KeyRound size={12} />
            Supports Login
          </button>

          {hasActiveFilter && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                src.clearFilters();
                setVisibleCount(INITIAL_VISIBLE);
              }}
            >
              <X size={12} />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {src.error && <ErrorBanner message={src.error} />}

      {src.loading ? (
        <div className="app-loading-state">
          <Loader2 size={18} className="spin" />
          <span>Loading crawler sources...</span>
        </div>
      ) : src.filtered.length === 0 ? (
        <div className="card stack" style={{ alignItems: 'center', padding: 36, textAlign: 'center', gap: 8 }}>
          <Globe size={26} className="muted" />
          <div style={{ fontWeight: 600 }}>No matching crawler sources</div>
          <div className="muted" style={{ fontSize: 13 }}>
            Try adjusting your search or capability filters.
          </div>
        </div>
      ) : (
        <>
          <div className="sources-grid">
            {visibleItems.map((item) => (
              <article
                key={item.domain}
                className={`card source-card stack${item.is_disabled ? ' is-disabled' : ''}`}
                style={{ gap: 8 }}
              >
                <div className="row-between" style={{ gap: 8, alignItems: 'flex-start' }}>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="source-domain-link"
                    title={item.url}
                  >
                    <Globe size={13} style={{ flexShrink: 0 }} />
                    <span>{item.domain}</span>
                    <ExternalLink size={11} className="muted" style={{ flexShrink: 0 }} />
                  </a>

                  <span className="pill" style={{ fontSize: 11, flexShrink: 0 }}>
                    {(item.language || 'en').toUpperCase()}
                  </span>
                </div>

                <div className="row" style={{ gap: 5, flexWrap: 'wrap' }}>
                  {item.total_novels > 0 && (
                    <span className="pill" style={{ fontSize: 11 }}>
                      <Layers size={10} />
                      {item.total_novels.toLocaleString()}{' '}
                      {item.total_novels === 1 ? 'novel' : 'novels'}
                    </span>
                  )}
                  {item.can_search && (
                    <span className="pill" style={{ fontSize: 11 }}>
                      Search
                    </span>
                  )}
                  {item.has_mtl && (
                    <span className="pill" style={{ fontSize: 11 }}>
                      MTL
                    </span>
                  )}
                  {item.has_manga && (
                    <span className="pill" style={{ fontSize: 11 }}>
                      Manga
                    </span>
                  )}
                  {item.can_login && (
                    <span className="pill" style={{ fontSize: 11 }}>
                      Login
                    </span>
                  )}
                  {item.is_disabled && (
                    <span className="pill request-status-pill is-failed" style={{ fontSize: 11 }}>
                      <AlertTriangle size={10} />
                      Disabled
                    </span>
                  )}
                </div>

                {item.disable_reason && (
                  <div className="source-disable-reason">{item.disable_reason}</div>
                )}

                <div
                  className="row-between muted"
                  style={{ fontSize: 11.5, marginTop: 'auto', paddingTop: 4 }}
                >
                  <span>{item.request_rate_limit}/s limit</span>
                  {item.github_url && (
                    <a
                      href={item.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="row muted"
                      style={{ gap: 4 }}
                      title={item.file_path}
                    >
                      <Code2 size={12} />
                      <span>Source</span>
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>

          {visibleItems.length < src.filtered.length && (
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 4 }}>
              <button
                type="button"
                className="btn"
                onClick={() => setVisibleCount((c) => c + 60)}
              >
                Show More ({visibleItems.length} / {src.filtered.length})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
