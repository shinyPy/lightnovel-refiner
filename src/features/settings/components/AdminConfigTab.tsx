import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw, Save, SlidersHorizontal } from 'lucide-react';
import { api } from '@/api';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import type { ConfigProperty, ConfigSection, ConfigUpdateRequest } from '@/types';
import { getErrorMessage } from '@/utils/errors';

interface AdminConfigTabProps {
  onNotify: (msg: string) => void;
}

export function AdminConfigTab({ onNotify }: AdminConfigTabProps) {
  const [sections, setSections] = useState<ConfigSection[]>([]);
  const [dirty, setDirty] = useState<Record<string, ConfigUpdateRequest>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadConfigs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.listServerConfigs();
      setSections(list);
      setDirty({});
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load server configuration'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConfigs();
  }, [loadConfigs]);

  const dirtyList = Object.values(dirty);

  function getFieldId(sectionKey: string, propKey: string) {
    return `${sectionKey}.${propKey}`;
  }

  function getValue(sectionKey: string, prop: ConfigProperty) {
    const id = getFieldId(sectionKey, prop.key);
    if (id in dirty) return dirty[id].value;
    return prop.value;
  }

  function setValue(sectionKey: string, propKey: string, value: unknown) {
    const id = getFieldId(sectionKey, propKey);
    setDirty((prev) => ({
      ...prev,
      [id]: { section: sectionKey, key: propKey, value },
    }));
  }

  async function handleSave() {
    if (dirtyList.length === 0) return;
    setSaving(true);
    setError(null);
    try {
      await api.patchServerConfigs(dirtyList);
      onNotify(`Saved ${dirtyList.length} server config change${dirtyList.length === 1 ? '' : 's'}`);
      await loadConfigs();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save server configuration'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="app-loading-state">
        <Loader2 size={18} className="spin" />
        <span>Loading server config...</span>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div className="row" style={{ gap: 8 }}>
          <SlidersHorizontal size={16} style={{ color: 'var(--accent)' }} />
          <h2 style={{ margin: 0, fontSize: 16 }}>Application Configuration</h2>
        </div>

        <div className="row" style={{ gap: 8 }}>
          <button
            type="button"
            className="btn btn-sm"
            disabled={loading || saving}
            onClick={() => void loadConfigs()}
          >
            <RefreshCw size={13} />
            Reload
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={saving || dirtyList.length === 0}
            onClick={() => void handleSave()}
          >
            {saving ? <Loader2 size={13} className="spin" /> : <Save size={13} />}
            {saving
              ? 'Saving...'
              : dirtyList.length > 0
                ? `Save (${dirtyList.length})`
                : 'Saved'}
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      {sections.map((section) => (
        <section key={section.key} className="card stack" style={{ gap: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 15 }}>{section.display_name || section.key}</h3>
            {section.description && (
              <p className="muted" style={{ margin: '4px 0 0', fontSize: 12.5 }}>
                {section.description}
              </p>
            )}
          </div>

          <div className="stack" style={{ gap: 10 }}>
            {section.properties.map((prop) => {
              const current = getValue(section.key, prop);
              const isDirty = getFieldId(section.key, prop.key) in dirty;
              const kind = (prop.value_kind || 'string').toLowerCase();

              if (kind === 'boolean') {
                return (
                  <label
                    key={prop.key}
                    className={`settings-toggle-row${isDirty ? ' is-dirty' : ''}`}
                  >
                    <div className="stack" style={{ gap: 2 }}>
                      <span style={{ fontWeight: 600, fontSize: 13 }}>
                        {prop.display_name || prop.key}
                      </span>
                      {prop.description && (
                        <span className="muted" style={{ fontSize: 12 }}>
                          {prop.description}
                        </span>
                      )}
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(current)}
                      onChange={(e) => setValue(section.key, prop.key, e.target.checked)}
                    />
                  </label>
                );
              }

              return (
                <div
                  key={prop.key}
                  className={`settings-config-field stack${isDirty ? ' is-dirty' : ''}`}
                  style={{ gap: 4 }}
                >
                  <label style={{ fontWeight: 600, fontSize: 13 }}>
                    {prop.display_name || prop.key}
                  </label>
                  {prop.description && (
                    <span className="muted" style={{ fontSize: 12 }}>
                      {prop.description}
                    </span>
                  )}
                  <input
                    type={
                      prop.sensitive
                        ? 'password'
                        : kind === 'integer'
                          ? 'number'
                          : 'text'
                    }
                    className="input"
                    value={current == null ? '' : String(current)}
                    placeholder={prop.sensitive ? '••••••••' : ''}
                    onChange={(e) => {
                      if (kind === 'integer') {
                        const num = e.target.value === '' ? null : Number(e.target.value);
                        setValue(section.key, prop.key, num);
                      } else {
                        setValue(section.key, prop.key, e.target.value);
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
