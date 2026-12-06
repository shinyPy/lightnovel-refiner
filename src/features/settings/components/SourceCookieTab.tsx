import { CheckCircle2, Cookie, Loader2, Save, Trash2 } from 'lucide-react';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import type { SourceCookieStatus } from '@/types';

interface SourceCookieTabProps {
  error: string | null;
  cookieStatus: SourceCookieStatus | null;
  cookieDraft: string;
  savingCookie: boolean;
  onCookieDraftChange: (value: string) => void;
  onSaveCookie: (clear?: boolean) => Promise<void>;
}

export function SourceCookieTab({
  error,
  cookieStatus,
  cookieDraft,
  savingCookie,
  onCookieDraftChange,
  onSaveCookie,
}: SourceCookieTabProps) {
  return (
    <>
      {error && <ErrorBanner message={error} />}

      <div className="row-between" style={{ flexWrap: 'wrap' }}>
        <div className="row" style={{ gap: 8 }}>
          <Cookie size={16} style={{ color: 'var(--accent)' }} />
          <span style={{ fontWeight: 600, fontSize: 14 }}>wtr-lab.com Session Cookie</span>
        </div>
        {cookieStatus?.has_cookie ? (
          <span className="pill" style={{ color: 'var(--success)' }}>
            <CheckCircle2 size={12} />
            Saved ({cookieStatus.cookie_names.length} cookies)
          </span>
        ) : (
          <span className="pill">Not configured</span>
        )}
      </div>

      <div
        className="muted"
        style={{
          fontSize: 13,
          lineHeight: 1.55,
          padding: 12,
          borderRadius: 8,
          background: 'var(--surface-muted)',
        }}
      >
        <div>
          <strong>How to copy your session cookie (after signing in with GitHub/Google):</strong>
        </div>
        <ol style={{ margin: '6px 0 0', paddingLeft: 18 }}>
          <li>
            Open a chapter on <code>wtr-lab.com</code> while signed in.
          </li>
          <li>
            Open DevTools (<code>F12</code>) → <strong>Network</strong> tab → reload the page.
          </li>
          <li>
            Click the <code>get</code> request (<code>/api/reader/get</code>) →{' '}
            <strong>Request Headers</strong> → copy the entire <code>cookie</code> value and
            paste it below.
          </li>
        </ol>
      </div>

      <div className="stack" style={{ gap: 6 }}>
        <label style={{ fontWeight: 600, fontSize: 13 }}>Cookie Header Value</label>
        <textarea
          className="input"
          rows={5}
          style={{ fontFamily: 'monospace', fontSize: 12.5, resize: 'vertical' }}
          placeholder="Paste the raw Cookie header value from wtr-lab.com here..."
          value={cookieDraft}
          onChange={(e) => onCookieDraftChange(e.target.value)}
        />
        <div className="muted" style={{ fontSize: 12 }}>
          Stored encrypted in your local <code>lncrawl</code> database via{' '}
          <code>SecretService</code> and attached automatically on chapter fetch / refetch.
        </div>
      </div>

      <div className="row-between" style={{ flexWrap: 'wrap' }}>
        {cookieStatus?.has_cookie ? (
          <button
            type="button"
            className="btn btn-sm"
            style={{ color: 'var(--danger)' }}
            disabled={savingCookie}
            onClick={() => void onSaveCookie(true)}
          >
            <Trash2 size={13} />
            Clear Saved Cookie
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          className="btn btn-primary"
          disabled={savingCookie || !cookieDraft.trim()}
          onClick={() => void onSaveCookie(false)}
        >
          {savingCookie ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
          {savingCookie ? 'Saving...' : 'Save Session Cookie'}
        </button>
      </div>
    </>
  );
}
