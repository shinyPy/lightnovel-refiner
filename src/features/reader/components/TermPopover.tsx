import { useEffect, useRef } from 'react';
import { Globe, Loader2, Pencil, Save, User as UserIcon, X } from 'lucide-react';
import type { GlossaryMap, GlossaryTermOptionsResponse } from '@/types';
import type { ActiveTermPopover } from '../reader.types';

interface TermPopoverProps {
  popover: ActiveTermPopover;
  glossary: GlossaryMap;
  termOptions: GlossaryTermOptionsResponse | null;
  loadingOptions: boolean;
  editingCustomTerm: boolean;
  draftTerm: string;
  savingTerm: boolean;
  onDraftTermChange: (value: string) => void;
  onStartCustomEdit: () => void;
  onSaveTerm: (valueOverride?: string) => void;
  onClose: () => void;
}

export function TermPopover({
  popover,
  glossary,
  termOptions,
  loadingOptions,
  editingCustomTerm,
  draftTerm,
  savingTerm,
  onDraftTermChange,
  onStartCustomEdit,
  onSaveTerm,
  onClose,
}: TermPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const activeVal = glossary[popover.rawTerm] || popover.currentValue;
  const voted = termOptions?.options || [];
  const defaultVal = termOptions?.default_term || null;
  const showDefaultPill =
    Boolean(defaultVal) && !voted.some((opt) => opt.to === defaultVal);
  const isTouchDevice =
    typeof window !== 'undefined' &&
    window.matchMedia('(pointer: coarse)').matches;

  // Dismiss on outside click or significant scroll on desktop
  useEffect(() => {
    const startScrollY = window.scrollY;

    function handleMouseDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (target.closest('span[data-glossary-term]')) return;
      onClose();
    }

    function handleScroll() {
      if (isTouchDevice) return;
      if (Math.abs(window.scrollY - startScrollY) > 64) {
        onClose();
      }
    }

    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [isTouchDevice, onClose]);

  return (
    <>
      <div
        className="term-popover-backdrop"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={popoverRef}
        className="term-popover stack"
        role="dialog"
        aria-label={`Glossary term ${popover.rawTerm}`}
        style={{ left: popover.x, top: popover.y, gap: 10 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="term-popover-handle" aria-hidden="true">
          <span />
        </div>

        <div className="row-between">
          <div className="row" style={{ gap: 6, minWidth: 0 }}>
            <span className="muted" style={{ fontSize: 12.5, flexShrink: 0 }}>
              {popover.isNewCustom ? 'Replace all' : 'From'}
            </span>
            <span className="term-popover-raw">{popover.rawTerm}</span>
          </div>
          <button
            type="button"
            className="reader-icon-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={15} />
          </button>
        </div>

        {!popover.isNewCustom &&
          (loadingOptions ? (
            <div className="row muted" style={{ fontSize: 12.5, padding: '6px 0' }}>
              <Loader2 size={13} className="spin" />
              <span>Loading community votes...</span>
            </div>
          ) : voted.length > 0 || showDefaultPill ? (
            <div className="stack" style={{ gap: 6 }}>
              <div className="muted" style={{ fontSize: 12 }}>
                To (tap to apply):
              </div>
              <div className="term-options-list">
                {voted.map((opt) => {
                  const isSelected = activeVal === opt.to;
                  return (
                    <button
                      key={opt.to}
                      type="button"
                      className={`term-vote-pill ${isSelected ? 'active' : ''}`}
                      disabled={savingTerm}
                      onClick={() => onSaveTerm(opt.to)}
                      title={`${opt.userCount} reader vote(s)`}
                    >
                      <span className="term-vote-count">
                        <UserIcon size={11} />
                        {opt.userCount}
                      </span>
                      <span className="term-vote-label">{opt.to}</span>
                    </button>
                  );
                })}

                {showDefaultPill && defaultVal && (
                  <button
                    type="button"
                    className={`term-vote-pill ${activeVal === defaultVal ? 'active' : ''}`}
                    disabled={savingTerm}
                    onClick={() => onSaveTerm(defaultVal)}
                    title="Original default translation"
                  >
                    <span className="term-vote-count">
                      <Globe size={11} />
                    </span>
                    <span className="term-vote-label">{defaultVal}</span>
                  </button>
                )}
              </div>
            </div>
          ) : null)}

        {editingCustomTerm ? (
          <>
            <input
              className="input"
              value={draftTerm}
              onChange={(e) => onDraftTermChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSaveTerm();
                if (e.key === 'Escape') onClose();
              }}
              placeholder={
                popover.isNewCustom
                  ? `Replace "${popover.rawTerm}" with...`
                  : 'Enter custom translation...'
              }
              autoFocus={!isTouchDevice}
            />

            <div className="row-between">
              <span className="muted" style={{ fontSize: 11.5 }}>
                Updates all chapters & exports
              </span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={savingTerm || !draftTerm.trim()}
                onClick={() => onSaveTerm()}
              >
                <Save size={13} />
                {savingTerm ? 'Saving...' : popover.isNewCustom ? 'Replace All' : 'Apply'}
              </button>
            </div>
          </>
        ) : (
          <div className="row-between" style={{ paddingTop: 2 }}>
            <span className="muted" style={{ fontSize: 11.5 }}>
              Updates reader & exports
            </span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={onStartCustomEdit}
            >
              <Pencil size={12} />
              Edit
            </button>
          </div>
        )}
      </div>
    </>
  );
}
