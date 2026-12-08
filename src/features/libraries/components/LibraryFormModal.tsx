import { useState, type FormEvent } from 'react';
import { Globe, Lock, Save, X } from 'lucide-react';
import type { UserLibrary } from '@/types';
import { getErrorMessage } from '@/utils/errors';

interface LibraryFormModalProps {
  initial?: UserLibrary | null;
  onSubmit: (values: {
    name: string;
    description: string;
    is_public: boolean;
  }) => Promise<void>;
  onClose: () => void;
}

export function LibraryFormModal({
  initial,
  onSubmit,
  onClose,
}: LibraryFormModalProps) {
  const [name, setName] = useState(initial?.name || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [isPublic, setIsPublic] = useState(Boolean(initial?.is_public));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Library name is required');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        name: trimmed,
        description: description.trim(),
        is_public: isPublic,
      });
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save library'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form
        className="modal-card stack"
        style={{ maxWidth: 460, gap: 14 }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => void handleSubmit(e)}
      >
        <div className="row-between">
          <h2 style={{ margin: 0, fontSize: 17 }}>
            {initial ? 'Edit Library' : 'New Library'}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <label className="stack" style={{ gap: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>Name</span>
          <input
            className="input"
            placeholder="e.g. Favorite Fanfics, Reading List..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            maxLength={120}
          />
        </label>

        <label className="stack" style={{ gap: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>
            Description <span className="muted">(optional)</span>
          </span>
          <textarea
            className="input"
            rows={3}
            placeholder="What kind of novels go in this library?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={{ resize: 'vertical' }}
          />
        </label>

        <div className="row" style={{ gap: 8 }}>
          <button
            type="button"
            className={`btn btn-sm ${!isPublic ? 'btn-primary' : ''}`}
            style={{ flex: 1 }}
            onClick={() => setIsPublic(false)}
          >
            <Lock size={13} />
            Private
          </button>
          <button
            type="button"
            className={`btn btn-sm ${isPublic ? 'btn-primary' : ''}`}
            style={{ flex: 1 }}
            onClick={() => setIsPublic(true)}
          >
            <Globe size={13} />
            Public
          </button>
        </div>

        {error && (
          <div style={{ color: 'var(--danger)', fontSize: 12.5 }}>{error}</div>
        )}

        <div className="row-between" style={{ paddingTop: 4 }}>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving || !name.trim()}
          >
            <Save size={14} />
            {saving ? 'Saving...' : initial ? 'Save Changes' : 'Create Library'}
          </button>
        </div>
      </form>
    </div>
  );
}
