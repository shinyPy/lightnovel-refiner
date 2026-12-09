import { useEffect, useState } from 'react';
import { CheckCircle2, Cookie, Globe, Loader2, Save, Trash2 } from 'lucide-react';
import { api } from '@/api';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import type { SourceCookieStatus } from '@/types';
import { getErrorMessage } from '@/utils/errors';

interface SourceCookiesSettingsTabProps {
  onNotify: (msg: string) => void;
}

const PRESET_DOMAINS = ['wtr-lab.com', 'webnovel.com'];

export function SourceCookiesSettingsTab({ onNotify }: SourceCookiesSettingsTabProps) {
  const [domain, setDomain] = useState('wtr-lab.com');
  const [customDomain, setCustomDomain] = useState('');
  const [status, setStatus] = useState<SourceCookieStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [cookieDraft, setCookieDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getSourceCookieStatus(domain)
      .then((res) => {
        if (!cancelled) setStatus(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setStatus(null);
          setError(getErrorMessage(err, 'Failed to check saved cookie status'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [domain]);

  function handleSelectCustomDomain() {
    const cleaned = customDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');
    if (!cleaned) return;
    setDomain(cleaned);
    setCustomDomain('');
    setCookieDraft('');
  }

  async function handleSave(clear = false) {
    setSaving(true);
    setError(null);
    try {
      const res = await api.updateSourceCookie(domain, clear ? '' : cookieDraft);
      setStatus(res);
      setCookieDraft('');
      onNotify(
        clear
          ? `Cleared saved session cookie for ${res.domain}`
          : `Saved ${res.cookie_names.length} cookies for ${res.domain}`,
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update session cookie'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card stack" style={{ gap: 14 }}>
      <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div className="row" style={{ gap: 8 }}>
          <Cookie size={16} style={{ color: 'var(--accent)' }} />
          <h2 style={{ margin: 0, fontSize: 16 }}>Source Session Cookies</h2>
        </div>
        {loading ? (
          <span className="pill">
            <Loader2 size={11} className="spin" />
            Checking...
          </span>
        ) : status?.has_cookie ? (
          <span className="pill" style={{ color: 'var(--success, #2f855a)' }}>
            <CheckCircle2 size={12} />
            Saved ({status.cookie_names.length} cookies)
          </span>
        ) : (
          <span className="pill">Not configured</span>
        )}
      </div>

      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        {PRESET_DOMAINS.map((d) => (
          <button
            key={d}
            type="button"
            className={`btn btn-sm ${domain === d ? 'btn-primary' : ''}`}
            onClick={() => {
              setDomain(d);
              setCookieDraft('');
            }}
          >
            <Globe size={12} />
            {d}
          </button>
        ))}
        <div className="row" style={{ gap: 6, flex: 1, minWidth: 200 }}>
          <input
            className="input"
            style={{ fontSize: 12.5, padding: '5px 8px', flex: 1 }}
            placeholder="Or another domain (e.g. site.com)"
            value={customDomain}
            onChange={(e) => setCustomDomain(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSelectCustomDomain();
              }
            }}
          />
          <button
            type="button"
            className="btn btn-sm"
            disabled={!customDomain.trim()}
            onClick={handleSelectCustomDomain}
          >
            Switch
          </button>
        </div>
      </div>

      <div
        className="muted"
        style={{
          fontSize: 12.5,
          lineHeight: 1.55,
          padding: 12,
          borderRadius: 8,
          background: 'var(--surface-muted)',
        }}
      >
        <div>
          <strong>Active domain:</strong> <code>{domain}</code>
        </div>
        <div style={{ marginTop: 4 }}>
          Open DevTools (<code>F12</code>) → <strong>Network</strong> → reload a signed-in page on{' '}
          <code>{domain}</code> → copy the full <code>cookie</code> request header and paste it
          below. Stored encrypted in your local <code>lncrawl</code> database.
        </div>
      </div>

      <div className="stack" style={{ gap: 6 }}>
        <label style={{ fontWeight: 600, fontSize: 13 }}>
          Cookie Header Value ({domain})
        </label>
        <textarea
          className="input"
          rows={5}
          style={{ fontFamily: 'monospace', fontSize: 12.5, resize: 'vertical' }}
          placeholder={`Paste the raw Cookie header value from ${domain}...`}
          value={cookieDraft}
          onChange={(e) => setCookieDraft(e.target.value)}
        />
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
        {status?.has_cookie ? (
          <button
            type="button"
            className="btn btn-sm"
            style={{ color: 'var(--danger)' }}
            disabled={saving}
            onClick={() => void handleSave(true)}
          >
            <Trash2 size={13} />
            Clear Saved Cookie
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={saving || !cookieDraft.trim()}
          onClick={() => void handleSave(false)}
        >
          {saving ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
          {saving ? 'Saving...' : 'Save Session Cookie'}
        </button>
      </div>
    </section>
  );
}
