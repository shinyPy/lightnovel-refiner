import { useEffect, useState } from 'react';
import { Check, FolderPlus, Library, Loader2, Plus, X } from 'lucide-react';
import { api } from '@/api';
import type { LibraryItem } from '@/types';
import { getErrorMessage } from '@/utils/errors';

interface AddToLibraryModalProps {
  novelId: string;
  novelTitle: string;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export function AddToLibraryModal({
  novelId,
  novelTitle,
  onNotify,
  onClose,
}: AddToLibraryModalProps) {
  const [libraries, setLibraries] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .listMyLibraryItems()
      .then((items) => {
        if (!cancelled) setLibraries(items);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Failed to load libraries'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAdd(lib: LibraryItem) {
    setBusyId(lib.id);
    setError(null);
    try {
      await api.addNovelToLibrary(lib.id, novelId);
      setAddedIds((prev) => new Set(prev).add(lib.id));
      onNotify(`Added "${novelTitle}" to "${lib.name}"`);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to add novel to library'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleQuickCreate() {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setCreating(true);
    setError(null);
    try {
      const created = await api.createLibrary({
        name: trimmed,
        description: '',
        is_public: false,
      });
      await api.addNovelToLibrary(created.id, novelId);
      setLibraries((prev) => [
        {
          id: created.id,
          name: created.name,
          description: created.description,
          cover_file: created.cover_file,
          cover_available: created.cover_available,
          is_public: created.is_public,
        },
        ...prev,
      ]);
      setAddedIds((prev) => new Set(prev).add(created.id));
      setNewName('');
      onNotify(`Created "${created.name}" and added "${novelTitle}"`);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create library'));
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card stack"
        style={{ maxWidth: 440, gap: 12 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row-between">
          <div className="row" style={{ gap: 8 }}>
            <FolderPlus size={16} />
            <h2 style={{ margin: 0, fontSize: 16 }}>Add to Library</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="muted" style={{ fontSize: 12.5 }}>
          Choose a library for <strong>{novelTitle}</strong>:
        </div>

        {loading ? (
          <div className="row muted" style={{ padding: '16px 0', justifyContent: 'center' }}>
            <Loader2 size={16} className="spin" />
            <span>Loading your libraries...</span>
          </div>
        ) : libraries.length === 0 ? (
          <div className="muted" style={{ fontSize: 13, padding: '8px 0' }}>
            You don&apos;t have any libraries yet. Create one below!
          </div>
        ) : (
          <div className="stack" style={{ maxHeight: 240, overflowY: 'auto', gap: 6 }}>
            {libraries.map((lib) => {
              const isAdded = addedIds.has(lib.id);
              const isBusy = busyId === lib.id;
              return (
                <button
                  key={lib.id}
                  type="button"
                  className={`btn ${isAdded ? 'btn-primary' : ''}`}
                  disabled={isBusy}
                  onClick={() => void handleAdd(lib)}
                  style={{
                    justifyContent: 'space-between',
                    height: 'auto',
                    padding: '8px 10px',
                    textAlign: 'left',
                  }}
                >
                  <div className="row" style={{ gap: 8, minWidth: 0 }}>
                    <Library size={14} style={{ flexShrink: 0 }} />
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {lib.name}
                    </span>
                  </div>
                  {isBusy ? (
                    <Loader2 size={14} className="spin" />
                  ) : isAdded ? (
                    <Check size={14} />
                  ) : (
                    <Plus size={14} />
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div
          className="row"
          style={{
            gap: 6,
            paddingTop: 10,
            borderTop: '1px solid var(--border)',
          }}
        >
          <input
            className="input"
            style={{ flex: 1, fontSize: 13 }}
            placeholder="Quick create new library..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleQuickCreate();
              }
            }}
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={creating || !newName.trim()}
            onClick={() => void handleQuickCreate()}
          >
            {creating ? <Loader2 size={13} className="spin" /> : <Plus size={13} />}
            Create &amp; Add
          </button>
        </div>

        {error && (
          <div style={{ color: 'var(--danger)', fontSize: 12.5 }}>{error}</div>
        )}
      </div>
    </div>
  );
}
