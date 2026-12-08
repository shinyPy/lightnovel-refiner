import { useMemo, useState } from 'react';
import { Plus, Save, Search, Trash2, X } from 'lucide-react';
import type { GlossaryMap } from '@/types';
import type { GlossaryDrawerProps, GlossaryRowItem } from '../glossary.types';
import { WtrLabLinkSection } from './WtrLabLinkSection';

export function GlossaryDrawer({
  novelId,
  novelTitle,
  novelDomain,
  language,
  terms,
  saving,
  onSave,
  onWtrLabLinkChanged,
  onNotify,
  onClose,
}: GlossaryDrawerProps) {
  const [filter, setFilter] = useState('');
  const [rows, setRows] = useState<GlossaryRowItem[]>(() =>
    Object.entries(terms).map(([raw, chosen], idx) => ({
      id: idx + 1,
      raw,
      chosen,
    })),
  );

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) => r.raw.toLowerCase().includes(q) || r.chosen.toLowerCase().includes(q),
    );
  }, [rows, filter]);

  function addRow() {
    const nextId = rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
    setRows([{ id: nextId, raw: '', chosen: '' }, ...rows]);
  }

  function updateRow(id: number, patch: Partial<GlossaryRowItem>) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function removeRow(id: number) {
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  async function handleSave() {
    const next: GlossaryMap = {};
    for (const row of rows) {
      const raw = row.raw.trim();
      const chosen = row.chosen.trim();
      if (raw && chosen) {
        next[raw] = chosen;
      }
    }
    await onSave(next);
  }

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer stack" onClick={(e) => e.stopPropagation()}>
        <div className="row-between">
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>
              Glossary ({language.toUpperCase()})
            </div>
            <div className="muted">
              {rows.length} terms — applies to both Reader and Exports
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {novelId && novelDomain !== 'wtr-lab.com' && (
          <WtrLabLinkSection
            novelId={novelId}
            novelTitle={novelTitle}
            language={language}
            onLinkChanged={onWtrLabLinkChanged}
            onNotify={onNotify}
          />
        )}

        <div className="row">
          <div className="row" style={{ flex: 1 }}>
            <Search size={15} className="muted" />
            <input
              className="input"
              placeholder="Filter terms..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <button className="btn btn-sm" onClick={addRow}>
            <Plus size={14} />
            Add
          </button>
        </div>

        <div
          className="stack"
          style={{ flex: 1, overflowY: 'auto', paddingRight: 4, gap: 8 }}
        >
          {filtered.length === 0 ? (
            <div className="muted" style={{ textAlign: 'center', padding: 24 }}>
              No glossary terms yet.
            </div>
          ) : (
            filtered.map((row) => (
              <div key={row.id} className="glossary-row">
                <input
                  className="input"
                  style={{ fontSize: 13, padding: '6px 8px' }}
                  placeholder="Raw term"
                  value={row.raw}
                  onChange={(e) => updateRow(row.id, { raw: e.target.value })}
                />
                <span className="muted glossary-arrow">→</span>
                <input
                  className="input"
                  style={{ fontSize: 13, padding: '6px 8px' }}
                  placeholder="Chosen term"
                  value={row.chosen}
                  onChange={(e) => updateRow(row.id, { chosen: e.target.value })}
                />
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--danger)' }}
                  onClick={() => removeRow(row.id)}
                  aria-label="Delete term"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="row-between" style={{ paddingTop: 8, borderTop: '1px solid var(--border)' }}>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={() => void handleSave()} disabled={saving}>
            <Save size={14} />
            {saving ? 'Saving...' : 'Save Glossary'}
          </button>
        </div>
      </div>
    </div>
  );
}
