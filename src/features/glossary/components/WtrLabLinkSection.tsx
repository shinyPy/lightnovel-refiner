import { useEffect, useState } from 'react';
import {
  ExternalLink,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  Unlink,
} from 'lucide-react';
import { api } from '@/api';
import type {
  WtrLabGlossaryLink,
  WtrLabGlossaryMode,
  WtrLabSearchResult,
} from '@/types';
import { getErrorMessage } from '@/utils/errors';

interface WtrLabLinkSectionProps {
  novelId: string;
  novelTitle?: string;
  language: string;
  onLinkChanged?: () => void | Promise<void>;
  onNotify?: (msg: string) => void;
}

function looksLikeWtrLabTarget(val: string): boolean {
  const s = val.trim();
  return /^\d+$/.test(s) || /wtr-lab\.com\/.*(?:serie-|novel\/)\d+/i.test(s);
}

export function WtrLabLinkSection({
  novelId,
  novelTitle,
  language,
  onLinkChanged,
  onNotify,
}: WtrLabLinkSectionProps) {
  const [link, setLink] = useState<WtrLabGlossaryLink | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState(novelTitle || '');
  const [mode, setMode] = useState<WtrLabGlossaryMode>('highlight');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<WtrLabSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getWtrLabGlossaryLink(novelId, language)
      .then((res) => {
        if (cancelled) return;
        setLink(res);
        setMode(res.mode || 'highlight');
      })
      .catch(() => {
        if (!cancelled) setLink(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [novelId, language]);

  async function handleSearch() {
    const q = query.trim();
    if (!q) return;
    if (looksLikeWtrLabTarget(q)) {
      await handleLink(q, undefined, mode, false);
      return;
    }
    setSearching(true);
    setError(null);
    setHasSearched(true);
    try {
      const items = await api.searchWtrLabNovels(q);
      setResults(items);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to search WTR-Lab'));
      setResults([]);
    } finally {
      setSearching(false);
    }
  }

  async function handleLink(
    urlOrRawId: string,
    title?: string,
    nextMode: WtrLabGlossaryMode = mode,
    forceRefresh = false,
  ) {
    setBusy(true);
    setError(null);
    try {
      const res = await api.linkWtrLabGlossary(
        novelId,
        {
          url_or_raw_id: urlOrRawId,
          mode: nextMode,
          title: title ?? link?.title ?? undefined,
          force_refresh: forceRefresh,
        },
        language,
      );
      setLink(res);
      setMode(res.mode);
      setResults([]);
      setHasSearched(false);
      await onLinkChanged?.();
      onNotify?.(
        `Linked WTR-Lab glossary (${res.term_count} terms, ${res.glossaries.length} source${res.glossaries.length === 1 ? '' : 's'})`,
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to link WTR-Lab glossary'));
    } finally {
      setBusy(false);
    }
  }

  async function handleModeChange(nextMode: WtrLabGlossaryMode) {
    setMode(nextMode);
    if (link?.linked && link.raw_id) {
      await handleLink(link.url || link.raw_id, link.title || undefined, nextMode, false);
    }
  }

  async function handleUnlink() {
    setBusy(true);
    setError(null);
    try {
      const res = await api.unlinkWtrLabGlossary(novelId, language);
      setLink(res);
      await onLinkChanged?.();
      onNotify?.('Unlinked WTR-Lab glossary (manual overrides preserved)');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to unlink WTR-Lab glossary'));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div
        className="card row muted"
        style={{ padding: '10px 12px', fontSize: 12.5, gap: 8 }}
      >
        <Loader2 size={14} className="spin" />
        <span>Checking WTR-Lab glossary link...</span>
      </div>
    );
  }

  if (link?.native_wtrlab) {
    return null;
  }

  const isDirectTarget = looksLikeWtrLabTarget(query);

  return (
    <div
      className="card stack"
      style={{
        padding: '10px 12px',
        gap: 8,
        background: 'var(--bg-elevated, var(--bg-soft))',
        border: '1px solid var(--border)',
      }}
    >
      <div className="row-between" style={{ gap: 8 }}>
        <div className="row" style={{ gap: 6, minWidth: 0 }}>
          <Link2 size={14} />
          <span style={{ fontWeight: 600, fontSize: 13 }}>
            WTR-Lab Glossary (FF &amp; Votes)
          </span>
        </div>
        {link?.linked && (
          <div className="row" style={{ gap: 4 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={busy}
              title="Refresh terms from WTR-Lab"
              onClick={() =>
                link.raw_id &&
                void handleLink(link.url || link.raw_id, link.title || undefined, mode, true)
              }
            >
              <RefreshCw size={13} className={busy ? 'spin' : undefined} />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--danger)' }}
              disabled={busy}
              title="Unlink WTR-Lab glossary"
              onClick={() => void handleUnlink()}
            >
              <Unlink size={13} />
            </button>
          </div>
        )}
      </div>

      {link?.linked ? (
        <div className="stack" style={{ gap: 6 }}>
          <div className="row-between" style={{ gap: 8, fontSize: 12.5 }}>
            <div style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <strong>{link.title || `Series #${link.raw_id}`}</strong>
              <span className="muted"> · {link.alias_count} matched terms</span>
            </div>
            {link.url && (
              <a
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="muted row"
                style={{ gap: 3, fontSize: 11.5, flexShrink: 0 }}
              >
                <span>#{link.raw_id}</span>
                <ExternalLink size={11} />
              </a>
            )}
          </div>

          {link.glossaries.length > 0 && (
            <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>
              {link.glossaries.map((g) => (
                <span
                  key={g.source_id}
                  className="badge"
                  style={{ fontSize: 11, padding: '2px 7px' }}
                  title={g.source_id}
                >
                  {g.type === 'generic' ? 'FF' : 'Novel'}: {g.title} ({g.term_count})
                </span>
              ))}
            </div>
          )}

          <div className="row" style={{ gap: 6, paddingTop: 2 }}>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'highlight' ? 'btn-primary' : ''}`}
              disabled={busy}
              style={{ flex: 1, fontSize: 12 }}
              onClick={() => void handleModeChange('highlight')}
              title="Keep Webnovel wording untouched until you click a term and pick a replacement"
            >
              Highlight Only
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'replace' ? 'btn-primary' : ''}`}
              disabled={busy}
              style={{ flex: 1, fontSize: 12 }}
              onClick={() => void handleModeChange('replace')}
              title="Automatically replace matched terms with WTR-Lab default translations"
            >
              Auto-Replace
            </button>
          </div>
        </div>
      ) : (
        <div className="stack" style={{ gap: 6 }}>
          <div className="muted" style={{ fontSize: 12 }}>
            Link the matching WTR-Lab novel to enable its FF/fandom glossaries and community term votes.
          </div>

          <div className="row" style={{ gap: 6 }}>
            <input
              className="input"
              style={{ fontSize: 12.5, padding: '6px 8px', flex: 1 }}
              placeholder="Search WTR-Lab title or paste URL / ID..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleSearch();
                }
              }}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busy || searching || !query.trim()}
              onClick={() => void handleSearch()}
            >
              {searching || busy ? (
                <Loader2 size={13} className="spin" />
              ) : isDirectTarget ? (
                <Link2 size={13} />
              ) : (
                <Search size={13} />
              )}
              <span>{isDirectTarget ? 'Link' : 'Search'}</span>
            </button>
          </div>

          <div className="row" style={{ gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'highlight' ? 'btn-primary' : ''}`}
              disabled={busy}
              style={{ flex: 1, fontSize: 11.5 }}
              onClick={() => setMode('highlight')}
            >
              Highlight Only (keep wording)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'replace' ? 'btn-primary' : ''}`}
              disabled={busy}
              style={{ flex: 1, fontSize: 11.5 }}
              onClick={() => setMode('replace')}
            >
              Auto-Replace Defaults
            </button>
          </div>

          {hasSearched && !searching && results.length === 0 && !error && (
            <div className="muted" style={{ fontSize: 12, padding: '4px 0' }}>
              No WTR-Lab novels found. Try a shorter title or paste the WTR-Lab URL directly.
            </div>
          )}

          {results.length > 0 && (
            <div
              className="stack"
              style={{
                maxHeight: 170,
                overflowY: 'auto',
                gap: 4,
                paddingTop: 2,
              }}
            >
              {results.slice(0, 8).map((item) => (
                <button
                  key={item.raw_id}
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() => void handleLink(item.url, item.title, mode, false)}
                  style={{
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    padding: '6px 8px',
                    height: 'auto',
                    gap: 8,
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: 600,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.title}
                    </div>
                    <div className="muted" style={{ fontSize: 11 }}>
                      {item.author ? `${item.author} · ` : ''}
                      {item.chapter_count} ch · {item.status}
                    </div>
                  </div>
                  <span className="muted" style={{ fontSize: 11, flexShrink: 0 }}>
                    Link
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <div style={{ color: 'var(--danger)', fontSize: 12 }}>{error}</div>
      )}
    </div>
  );
}
