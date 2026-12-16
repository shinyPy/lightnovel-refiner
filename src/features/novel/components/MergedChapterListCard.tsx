import { useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Eye,
  GitMerge,
  Globe,
  Loader2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ChapterRangeInputs } from '@/components/ui/ChapterRangeInputs';
import type { MergeChaptersPreviewResponse, MergedChapter } from '@/types';
import { NOVEL_CHAPTER_PAGE_SIZE } from '../hooks/useNovelDetail';

interface MergedChapterListCardProps {
  mergedChapters: MergedChapter[];
  mergedTotal: number;
  mergedOffset: number;
  rawChapterTotal: number;
  mergeFrom: number;
  mergeTo: number;
  preview: MergeChaptersPreviewResponse | null;
  previewing: boolean;
  applying: boolean;
  clearing: boolean;
  onMergeFromChange: (from: number) => void;
  onMergeToChange: (to: number) => void;
  onPreview: () => void;
  onApply: () => void;
  onDismissPreview: () => void;
  onClear: () => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onJumpToOffset: (nextOffset: number) => void;
  onOpenMergedChapter: (mergedId: string) => void;
  copyingChapterId: string | null;
  copiedChapterId: string | null;
  onCopyMergedChapter: (chapter: MergedChapter) => void;
}

function formatSourceRange(start: number, end: number): string {
  if (!start) return '—';
  return start === end ? `Sec ${start}` : `Sec ${start}–${end}`;
}

export function MergedChapterListCard({
  mergedChapters,
  mergedTotal,
  mergedOffset,
  rawChapterTotal,
  mergeFrom,
  mergeTo,
  preview,
  previewing,
  applying,
  clearing,
  onMergeFromChange,
  onMergeToChange,
  onPreview,
  onApply,
  onDismissPreview,
  onClear,
  onPrevPage,
  onNextPage,
  onJumpToOffset,
  onOpenMergedChapter,
  copyingChapterId,
  copiedChapterId,
  onCopyMergedChapter,
}: MergedChapterListCardProps) {
  const [toolsOpen, setToolsOpen] = useState(mergedTotal === 0);
  const [confirmClear, setConfirmClear] = useState(false);
  const [jumpInput, setJumpInput] = useState('');

  const busy = previewing || applying || clearing;
  const showTools = toolsOpen || mergedTotal === 0 || Boolean(preview) || busy;

  const currentPage = Math.floor(mergedOffset / NOVEL_CHAPTER_PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(mergedTotal / NOVEL_CHAPTER_PAGE_SIZE));
  const hasMultiplePages = mergedTotal > NOVEL_CHAPTER_PAGE_SIZE;

  function applyPreset(from: number, to: number) {
    const max = Math.max(1, rawChapterTotal);
    const safeFrom = Math.max(1, Math.min(from, max));
    const safeTo = Math.max(safeFrom, Math.min(to, max));
    onMergeFromChange(safeFrom);
    onMergeToChange(safeTo);
  }

  function handleJumpSubmit(e: FormEvent) {
    e.preventDefault();
    const target = Number(jumpInput);
    if (!Number.isFinite(target) || target < 1 || mergedTotal === 0) return;
    const clamped = Math.min(Math.floor(target), mergedTotal);
    const nextOffset =
      Math.floor((clamped - 1) / NOVEL_CHAPTER_PAGE_SIZE) * NOVEL_CHAPTER_PAGE_SIZE;
    onJumpToOffset(nextOffset);
    setJumpInput('');
  }

  function handleRowKeyDown(e: KeyboardEvent<HTMLElement>, mergedId: string) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpenMergedChapter(mergedId);
    }
  }

  function renderCopyButton(ch: MergedChapter) {
    return (
      <button
        type="button"
        className="btn btn-sm chapter-copy-btn"
        disabled={copyingChapterId !== null}
        title={
          ch.has_translated_paraphrased
            ? 'Copy transphrased merged chapter as formatted RTF / rich text'
            : ch.translated_languages?.length
              ? 'Copy translated merged chapter as formatted RTF / rich text'
              : ch.has_paraphrased
                ? 'Copy paraphrased merged chapter as formatted RTF / rich text'
                : 'Copy merged chapter as formatted RTF / rich text'
        }
        onClick={(e) => {
          e.stopPropagation();
          onCopyMergedChapter(ch);
        }}
      >
        {copyingChapterId === ch.id ? (
          <Loader2 size={13} className="spin" />
        ) : copiedChapterId === ch.id ? (
          <Check size={13} style={{ color: 'var(--success)' }} />
        ) : (
          <Copy size={13} />
        )}
        <span>{copiedChapterId === ch.id ? 'Copied' : 'Copy'}</span>
      </button>
    );
  }

  function renderStatusBadges(ch: MergedChapter) {
    return (
      <div className="chapter-row-badges">
        {ch.has_translated_paraphrased ? (
          <span
            className="pill chapter-pill-accent"
            title={
              ch.translated_languages?.length
                ? `Translated & Paraphrased (${ch.translated_languages
                    .map((l) => l.toUpperCase())
                    .join(', ')})`
                : 'Translated & Paraphrased'
            }
          >
            <Sparkles size={11} />
            <span>
              Transphrased
              {ch.translated_languages?.length
                ? ` (${ch.translated_languages.map((l) => l.toUpperCase()).join(', ')})`
                : ''}
            </span>
          </span>
        ) : ch.translated_languages && ch.translated_languages.length > 0 ? (
          <span
            className="pill chapter-pill-accent"
            title={`Translated (${ch.translated_languages
              .map((l) => l.toUpperCase())
              .join(', ')})`}
          >
            <Globe size={11} />
            <span>
              Translated ({ch.translated_languages.map((l) => l.toUpperCase()).join(', ')})
            </span>
          </span>
        ) : null}
        {ch.has_paraphrased && !ch.has_translated_paraphrased && (
          <span className="pill chapter-pill-accent">
            <Sparkles size={11} />
            <span>Paraphrased</span>
          </span>
        )}
        {ch.warnings && ch.warnings.length > 0 ? (
          <span
            className="pill chapter-pill-warning"
            title={ch.warnings.join('; ')}
          >
            <AlertTriangle size={11} />
            <span>
              {ch.warnings.length} warning{ch.warnings.length === 1 ? '' : 's'}
            </span>
          </span>
        ) : (
          <span className="pill chapter-pill-success">
            <BookOpen size={11} />
            <span>Ready</span>
          </span>
        )}
      </div>
    );
  }

  const paginationControls = (showJump: boolean) => (
    <div className="novel-pagination">
      <div className="novel-pagination-info muted">
        <span>
          {mergedOffset + 1}–
          {Math.min(mergedOffset + NOVEL_CHAPTER_PAGE_SIZE, mergedTotal)} of{' '}
          {mergedTotal.toLocaleString()}
        </span>
        {hasMultiplePages && (
          <span className="novel-pagination-page">
            Page {currentPage}/{totalPages}
          </span>
        )}
      </div>

      <div className="novel-pagination-actions">
        {showJump && hasMultiplePages && (
          <form className="novel-jump-form" onSubmit={handleJumpSubmit}>
            <input
              className="input novel-jump-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={mergedTotal}
              placeholder="Go to #"
              aria-label="Jump to merged chapter number"
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-sm"
              disabled={!jumpInput.trim()}
            >
              Go
            </button>
          </form>
        )}
        <div className="row" style={{ gap: 6 }}>
          <button
            type="button"
            className="btn btn-sm"
            disabled={mergedOffset === 0}
            onClick={onPrevPage}
            aria-label="Previous page"
          >
            <ChevronLeft size={14} />
            <span className="hide-mobile">Prev</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            disabled={mergedOffset + NOVEL_CHAPTER_PAGE_SIZE >= mergedTotal}
            onClick={onNextPage}
            aria-label="Next page"
          >
            <span className="hide-mobile">Next</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <section className="card stack novel-list-card" aria-label="Merged Chapters">
      <div className="novel-card-header">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <GitMerge size={16} />
          <h2 className="novel-section-title">
            Merged Chapters ({mergedTotal.toLocaleString()})
          </h2>
          <span className="pill" style={{ fontSize: 11.5 }}>
            Non-destructive
          </span>
        </div>

        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {mergedTotal > 0 && !confirmClear && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setConfirmClear(true)}
              disabled={busy}
              title="Remove merged chapters (raw sections stay untouched)"
            >
              <Trash2 size={13} />
              <span>Clear</span>
            </button>
          )}
          {mergedTotal > 0 && confirmClear && (
            <div className="row" style={{ gap: 6 }}>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={() => {
                  setConfirmClear(false);
                  onClear();
                }}
                disabled={busy}
              >
                {clearing ? (
                  <Loader2 size={13} className="spin" />
                ) : (
                  <Trash2 size={13} />
                )}
                <span>Confirm Clear</span>
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setConfirmClear(false)}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          )}
          {mergedTotal > 0 && (
            <button
              type="button"
              className={`btn btn-sm${showTools ? ' is-active-toggle' : ''}`}
              onClick={() => setToolsOpen((v) => !v)}
              aria-expanded={showTools}
            >
              <Eye size={13} />
              <span>Merge Tools</span>
              {showTools ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          )}
        </div>
      </div>

      {showTools && (
        <div className="novel-tool-panel">
          <div className="muted" style={{ fontSize: 12.5, lineHeight: 1.5 }}>
            Auto-detects chapter headings across downloaded raw sections and stitches
            mid-sentence seams into a separate virtual layer. Raw crawled chapters are
            never modified.
          </div>

          <div className="novel-tool-presets">
            <span className="muted" style={{ fontSize: 12 }}>
              Quick range:
            </span>
            <button
              type="button"
              className="pill novel-preset-btn"
              onClick={() => applyPreset(1, 20)}
              disabled={busy || rawChapterTotal === 0}
            >
              1–20
            </button>
            <button
              type="button"
              className="pill novel-preset-btn"
              onClick={() => applyPreset(1, 50)}
              disabled={busy || rawChapterTotal === 0}
            >
              1–50
            </button>
            <button
              type="button"
              className="pill novel-preset-btn"
              onClick={() => applyPreset(1, rawChapterTotal)}
              disabled={busy || rawChapterTotal === 0}
            >
              All ({rawChapterTotal})
            </button>
          </div>

          <div className="novel-tool-controls">
            <ChapterRangeInputs
              from={mergeFrom}
              to={mergeTo}
              max={rawChapterTotal}
              compact
              onChangeFrom={onMergeFromChange}
              onChangeTo={onMergeToChange}
            />
            <button
              type="button"
              className="btn btn-sm btn-primary novel-tool-submit"
              onClick={onPreview}
              disabled={busy || rawChapterTotal === 0}
            >
              {previewing ? (
                <Loader2 size={13} className="spin" />
              ) : (
                <Eye size={13} />
              )}
              {previewing ? 'Scanning...' : 'Preview Merge'}
            </button>
          </div>
        </div>
      )}

      {preview && (
        <div className="merge-preview-box">
          <div className="merge-preview-head">
            <div className="stack" style={{ gap: 8 }}>
              <div style={{ fontWeight: 600, fontSize: 13.5 }}>Dry-Run Preview</div>
              <div className="merge-preview-stats">
                <span className="pill">
                  Scanned: <strong>{preview.scanned_sections}</strong>
                </span>
                {preview.skipped_sections > 0 && (
                  <span className="pill">
                    Skipped: <strong>{preview.skipped_sections}</strong>
                  </span>
                )}
                <span className="pill chapter-pill-accent">
                  Detected: <strong>{preview.detected_chapters}</strong>
                </span>
                <span className="pill">
                  Seams: <strong>{preview.total_stitched_seams}</strong>
                </span>
                {preview.total_warnings > 0 && (
                  <span className="pill chapter-pill-warning">
                    <AlertTriangle size={11} />
                    <strong>{preview.total_warnings}</strong> warning
                    {preview.total_warnings === 1 ? '' : 's'}
                  </span>
                )}
              </div>
            </div>

            <div className="merge-preview-actions">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={onApply}
                disabled={busy || preview.items.length === 0}
              >
                {applying ? (
                  <Loader2 size={13} className="spin" />
                ) : (
                  <Check size={13} />
                )}
                {applying ? 'Saving...' : 'Apply & Save'}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={onDismissPreview}
                disabled={busy}
              >
                <X size={13} />
                Dismiss
              </button>
            </div>
          </div>

          {preview.items.length === 0 ? (
            <div className="muted" style={{ fontSize: 13 }}>
              No downloaded section content found in this range. Fetch some raw
              chapters first, then run Preview Merge again.
            </div>
          ) : (
            <>
              <div className="novel-table-wrap merge-preview-table-wrap">
                <table className="novel-table">
                  <thead>
                    <tr>
                      <th style={{ width: 48 }}>#</th>
                      <th>Detected Title</th>
                      <th>Sources</th>
                      <th className="is-num">Words</th>
                      <th className="is-num">Seams</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.items.map((item) => (
                      <tr key={item.serial}>
                        <td className="muted">#{item.serial}</td>
                        <td>
                          <div style={{ fontWeight: 500 }}>{item.title}</div>
                          {item.snippet && (
                            <div className="muted merge-snippet">{item.snippet}</div>
                          )}
                        </td>
                        <td className="is-nowrap">
                          <span className="pill">
                            {formatSourceRange(
                              item.source_start_serial,
                              item.source_end_serial,
                            )}
                          </span>
                        </td>
                        <td className="is-num">{item.word_count.toLocaleString()}</td>
                        <td className="is-num">
                          {item.stitched_seams > 0 ? item.stitched_seams : '—'}
                        </td>
                        <td>
                          <div className="chapter-row-badges">
                            {item.has_paraphrased && (
                              <span className="pill chapter-pill-accent">
                                <Sparkles size={11} />
                                Paraphrased
                              </span>
                            )}
                            {item.warnings.length > 0 ? (
                              <span className="pill chapter-pill-warning">
                                <AlertTriangle size={11} />
                                {item.warnings.join('; ')}
                              </span>
                            ) : (
                              !item.has_paraphrased && (
                                <span className="muted">OK</span>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="merged-mobile-list merge-preview-mobile-list">
                {preview.items.map((item) => (
                  <div key={item.serial} className="merged-mobile-card is-static">
                    <div className="chapter-row-main">
                      <span className="chapter-serial muted">#{item.serial}</span>
                      <span className="chapter-title">{item.title}</span>
                    </div>
                    {item.snippet && (
                      <div className="muted merge-snippet-mobile">{item.snippet}</div>
                    )}
                    <div className="merged-mobile-stats muted">
                      <span className="pill">
                        {formatSourceRange(
                          item.source_start_serial,
                          item.source_end_serial,
                        )}
                      </span>
                      <span>{item.word_count.toLocaleString()} words</span>
                      {item.stitched_seams > 0 && (
                        <span>
                          {item.stitched_seams} seam
                          {item.stitched_seams === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>
                    {(item.has_paraphrased || item.warnings.length > 0) && (
                      <div className="chapter-row-badges">
                        {item.has_paraphrased && (
                          <span className="pill chapter-pill-accent">
                            <Sparkles size={11} />
                            Paraphrased
                          </span>
                        )}
                        {item.warnings.length > 0 && (
                          <span className="pill chapter-pill-warning">
                            <AlertTriangle size={11} />
                            {item.warnings.join('; ')}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {mergedTotal > 0 ? (
        <>
          {paginationControls(true)}

          <div className="novel-table-wrap">
            <table className="novel-table">
              <thead>
                <tr>
                  <th style={{ width: 52 }}>#</th>
                  <th>Title</th>
                  <th>Source Sections</th>
                  <th className="is-num">Words</th>
                  <th className="is-num">Seams</th>
                  <th>Status</th>
                  <th className="is-num" style={{ width: 84 }}>
                    Copy
                  </th>
                </tr>
              </thead>
              <tbody>
                {mergedChapters.map((ch) => (
                  <tr
                    key={ch.id}
                    className="novel-table-clickable"
                    tabIndex={0}
                    role="button"
                    onClick={() => onOpenMergedChapter(ch.id)}
                    onKeyDown={(e) => handleRowKeyDown(e, ch.id)}
                  >
                    <td className="muted">#{ch.serial}</td>
                    <td style={{ fontWeight: 500 }}>{ch.title}</td>
                    <td className="is-nowrap">
                      <span className="pill">
                        {formatSourceRange(
                          ch.source_start_serial,
                          ch.source_end_serial,
                        )}
                      </span>
                    </td>
                    <td className="is-num">{ch.word_count.toLocaleString()}</td>
                    <td className="is-num">
                      {ch.stitched_seams > 0 ? ch.stitched_seams : '—'}
                    </td>
                    <td className="is-nowrap">{renderStatusBadges(ch)}</td>
                    <td className="is-num is-nowrap">{renderCopyButton(ch)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="merged-mobile-list">
            {mergedChapters.map((ch) => (
              <div
                key={ch.id}
                className="merged-mobile-card"
                role="button"
                tabIndex={0}
                onClick={() => onOpenMergedChapter(ch.id)}
                onKeyDown={(e) => handleRowKeyDown(e, ch.id)}
              >
                <div className="chapter-row-main">
                  <span className="chapter-serial muted">#{ch.serial}</span>
                  <span className="chapter-title">{ch.title}</span>
                </div>
                <div className="merged-mobile-stats muted">
                  <span className="pill">
                    {formatSourceRange(
                      ch.source_start_serial,
                      ch.source_end_serial,
                    )}
                  </span>
                  <span>{ch.word_count.toLocaleString()} words</span>
                  {ch.stitched_seams > 0 && (
                    <span>
                      {ch.stitched_seams} seam{ch.stitched_seams === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
                <div className="chapter-row-meta">
                  {renderStatusBadges(ch)}
                  {renderCopyButton(ch)}
                </div>
              </div>
            ))}
          </div>

          {hasMultiplePages && paginationControls(false)}
        </>
      ) : (
        !preview && (
          <div className="muted novel-empty-state">
            No merged chapters yet. Pick a raw section range above and click{' '}
            <strong>Preview Merge</strong> to auto-detect chapter headings.
          </div>
        )
      )}
    </section>
  );
}
