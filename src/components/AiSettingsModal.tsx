import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cookie,
  KeyRound,
  Loader2,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../api';
import type { ParaphraseSettings, SourceCookieStatus } from '../types';

interface Props {
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function AiSettingsModal({ onClose, onNotify }: Props) {
  const [activeTab, setActiveTab] = useState<'ai' | 'source'>('ai');
  const [settings, setSettings] = useState<ParaphraseSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [provider, setProvider] = useState('gemini');
  const [model, setModel] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [clearKey, setClearKey] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [maxChunkChars, setMaxChunkChars] = useState(6000);

  // Source session cookie state (e.g. wtr-lab.com GitHub/Google OAuth session)
  const [cookieStatus, setCookieStatus] = useState<SourceCookieStatus | null>(null);
  const [cookieDraft, setCookieDraft] = useState('');
  const [savingCookie, setSavingCookie] = useState(false);

  useEffect(() => {
    Promise.all([
      api.getParaphraseSettings(),
      api.getSourceCookieStatus('wtr-lab.com').catch(() => null),
    ])
      .then(([res, ck]) => {
        setSettings(res);
        setProvider(res.provider);
        setModel(res.model);
        setBaseUrl(res.base_url);
        setSystemPrompt(res.system_prompt);
        setTemperature(res.temperature);
        setMaxChunkChars(res.max_chunk_chars);
        if (ck) setCookieStatus(ck);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load settings');
      })
      .finally(() => setLoading(false));
  }, []);

  const currentPreset = settings?.presets.find((p) => p.id === provider);
  const keyInfo = settings?.configured_keys[provider];

  function handleProviderChange(nextProvider: string) {
    setProvider(nextProvider);
    setApiKey('');
    setClearKey(false);
    if (!settings) return;
    const preset = settings.presets.find((p) => p.id === nextProvider);
    setModel(settings.models[nextProvider] || preset?.default_model || '');
    setBaseUrl(settings.base_urls[nextProvider] || preset?.default_base_url || '');
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateParaphraseSettings({
        provider,
        model: model.trim(),
        base_url: baseUrl.trim(),
        api_key: apiKey.trim() || undefined,
        clear_api_key: clearKey,
        system_prompt: systemPrompt,
        temperature,
        max_chunk_chars: maxChunkChars,
      });
      setSettings(updated);
      setApiKey('');
      setClearKey(false);
      onNotify(`Saved AI Editor settings (${currentPreset?.name || provider})`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save AI settings');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveCookie(clear = false) {
    setSavingCookie(true);
    setError(null);
    try {
      const updated = await api.updateSourceCookie(
        'wtr-lab.com',
        clear ? '' : cookieDraft.trim(),
      );
      setCookieStatus(updated);
      setCookieDraft('');
      onNotify(
        clear
          ? 'Cleared WTR-Lab session cookie'
          : `Saved WTR-Lab session cookie (${updated.cookie_names.length} cookies)`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save session cookie');
    } finally {
      setSavingCookie(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div
          className="stack"
          style={{ padding: '16px 20px 12px', borderBottom: '1px solid var(--border)', gap: 12 }}
        >
          <div className="row-between">
            <div className="row" style={{ gap: 8 }}>
              <Sparkles size={18} style={{ color: 'var(--accent)' }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>Editor & Source Settings</div>
                <div className="muted">Configure LLM paraphrasing and WTR-Lab login session</div>
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>

          <div className="segmented" role="tablist">
            <button
              type="button"
              role="tab"
              className={activeTab === 'ai' ? 'active' : ''}
              onClick={() => {
                setActiveTab('ai');
                setError(null);
              }}
            >
              AI Editor
            </button>
            <button
              type="button"
              role="tab"
              className={activeTab === 'source' ? 'active' : ''}
              onClick={() => {
                setActiveTab('source');
                setError(null);
              }}
            >
              WTR-Lab Login {cookieStatus?.has_cookie ? '✓' : ''}
            </button>
          </div>
        </div>

        <div className="stack" style={{ padding: 20, overflowY: 'auto', gap: 16 }}>
          {loading ? (
            <div className="row muted" style={{ justifyContent: 'center', padding: 36 }}>
              <Loader2 size={16} className="spin" />
              <span>Loading settings...</span>
            </div>
          ) : activeTab === 'source' ? (
            <>
              {error && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: 'rgba(220, 38, 38, 0.1)',
                    color: 'var(--danger)',
                    fontSize: 13,
                  }}
                >
                  {error}
                </div>
              )}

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
                  onChange={(e) => setCookieDraft(e.target.value)}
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
                    onClick={() => void handleSaveCookie(true)}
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
                  onClick={() => void handleSaveCookie(false)}
                >
                  {savingCookie ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
                  {savingCookie ? 'Saving...' : 'Save Session Cookie'}
                </button>
              </div>
            </>
          ) : (
            <>
              {error && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: 'rgba(220, 38, 38, 0.1)',
                    color: 'var(--danger)',
                    fontSize: 13,
                  }}
                >
                  {error}
                </div>
              )}

              {/* Provider Selector */}
              <div className="stack" style={{ gap: 6 }}>
                <label style={{ fontWeight: 600, fontSize: 13 }}>LLM Provider</label>
                <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                  {settings?.presets.map((p) => {
                    const hasKey = settings.configured_keys[p.id]?.has_key;
                    const active = provider === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                        onClick={() => handleProviderChange(p.id)}
                      >
                        <span>{p.name}</span>
                        {hasKey && <CheckCircle2 size={12} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Model */}
              <div className="stack" style={{ gap: 6 }}>
                <label style={{ fontWeight: 600, fontSize: 13 }}>Model</label>
                <input
                  className="input"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder={currentPreset?.default_model || 'Enter model name'}
                />
                {currentPreset && currentPreset.models.length > 0 && (
                  <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                    {currentPreset.models.map((m) => (
                      <button
                        key={m}
                        type="button"
                        className="pill"
                        style={{
                          cursor: 'pointer',
                          borderColor: model === m ? 'var(--accent)' : undefined,
                          color: model === m ? 'var(--accent)' : undefined,
                        }}
                        onClick={() => setModel(m)}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* API Key */}
              <div className="stack" style={{ gap: 6 }}>
                <div className="row-between">
                  <label style={{ fontWeight: 600, fontSize: 13 }}>
                    API Key {!currentPreset?.requires_api_key && <span className="muted">(Optional)</span>}
                  </label>
                  {keyInfo?.has_key && !clearKey && (
                    <span className="row muted" style={{ fontSize: 12, gap: 4 }}>
                      <KeyRound size={12} />
                      {keyInfo.source === 'saved'
                        ? `Saved (${keyInfo.masked})`
                        : 'Using server env var'}
                    </span>
                  )}
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <input
                    className="input"
                    type="password"
                    value={apiKey}
                    onChange={(e) => {
                      setApiKey(e.target.value);
                      if (e.target.value) setClearKey(false);
                    }}
                    placeholder={
                      keyInfo?.has_key && !clearKey
                        ? 'Leave blank to keep existing key, or paste a new key'
                        : `Paste ${currentPreset?.name || provider} API key`
                    }
                  />
                  {keyInfo?.source === 'saved' && !clearKey && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ color: 'var(--danger)' }}
                      onClick={() => {
                        setApiKey('');
                        setClearKey(true);
                      }}
                      title="Remove saved API key for this provider"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                {clearKey && (
                  <div className="muted" style={{ fontSize: 12, color: 'var(--danger)' }}>
                    Saved API key for {currentPreset?.name || provider} will be removed on Save.
                  </div>
                )}
              </div>

              {/* Base URL */}
              <div className="stack" style={{ gap: 6 }}>
                <label style={{ fontWeight: 600, fontSize: 13 }}>Base URL</label>
                <input
                  className="input"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder={currentPreset?.default_base_url || 'https://...'}
                />
              </div>

              {/* Temperature & Chunk Size */}
              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack" style={{ flex: 1, minWidth: 160, gap: 6 }}>
                  <label style={{ fontWeight: 600, fontSize: 13 }}>
                    Temperature ({temperature.toFixed(2)})
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={1.5}
                    step={0.05}
                    value={temperature}
                    onChange={(e) => setTemperature(Number(e.target.value))}
                  />
                </div>
                <div className="stack" style={{ flex: 1, minWidth: 160, gap: 6 }}>
                  <label style={{ fontWeight: 600, fontSize: 13 }}>Max Chunk Size (chars)</label>
                  <input
                    className="input"
                    type="number"
                    min={1500}
                    max={24000}
                    step={500}
                    value={maxChunkChars}
                    onChange={(e) => setMaxChunkChars(Number(e.target.value) || 6000)}
                  />
                </div>
              </div>

              {/* System Prompt */}
              <div className="stack" style={{ gap: 6 }}>
                <div className="row-between">
                  <label style={{ fontWeight: 600, fontSize: 13 }}>Editorial System Prompt</label>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      if (settings) setSystemPrompt(settings.default_system_prompt);
                    }}
                  >
                    <RotateCcw size={12} />
                    Reset to Default
                  </button>
                </div>
                <textarea
                  className="input"
                  rows={10}
                  style={{ fontFamily: 'inherit', lineHeight: 1.5, resize: 'vertical' }}
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                />
                <div className="muted" style={{ fontSize: 12 }}>
                  Tip: Keep guideline #6 intact so the model preserves <code>[[TERM_N]]</code>{' '}
                  glossary placeholders.
                </div>
              </div>
            </>
          )}
        </div>

        {activeTab === 'ai' && (
          <div
            className="row-between"
            style={{ padding: '14px 20px', borderTop: '1px solid var(--border)' }}
          >
            <button className="btn" onClick={onClose}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={() => void handleSave()}
              disabled={loading || saving}
            >
              {saving ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
