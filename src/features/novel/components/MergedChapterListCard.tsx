import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  Eye,
  GitMerge,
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
  onOpenMergedChapter,
  copyingChapterId,
  copiedChapterId,
  onCopyMergedChapter,
}: MergedChapterListCardProps) {
  const busy = previewing || applying || clearing;

  return (
    <div className="card stack" style={{ gap: 14 }}>
      <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div className="row" style={{ gap: 8 }}>
          <GitMerge size={16} />
          <div style={{ fontWeight: 600, fontSize: 15 }}>
            Merged Chapters ({mergedTotal})
          </div>
          <span className="pill" style={{ fontSize: 11.5 }}>
            Non-destructive
          </span>
        </div>

        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          <ChapterRangeInputs
            from={mergeFrom}
            to={mergeTo}
            max={rawChapterTotal}
            compact
            onChangeFrom={onMergeFromChange}
            onChangeTo={onMergeToChange}
          />
          <button
            className="btn btn-sm btn-primary"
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
          {mergedTotal > 0 && (
            <button
              className="btn btn-sm"
              onClick={onClear}
              disabled={busy}
              title="Remove merged chapters (raw sections stay untouched)"
            >
              {clearing ? (
                <Loader2 size={13} className="spin" />
              ) : (
                <Trash2 size={13} />
              )}
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="muted" style={{ fontSize: 12.5 }}>
        Auto-detects chapter headings across downloaded raw sections and stitches
        mid-sentence seams into a separate virtual layer. Raw crawled chapters are
        never modified.
      </div>

      {preview && (
        <div
          className="stack"
          style={{
            gap: 10,
            padding: 12,
            borderRadius: 10,
            border: '1px solid var(--accent)',
            background: 'rgba(128, 128, 128, 0.06)',
          }}
        >
          <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
            <div style={{ fontSize: 13 }}>
              <strong>Dry-Run Preview:</strong> scanned{' '}
              <strong>{preview.scanned_sections}</strong> downloaded section
              {preview.scanned_sections === 1 ? '' : 's'}
              {preview.skipped_sections > 0
                ? ` (${preview.skipped_sections} not downloaded)`
                : ''}{' '}
              → detected <strong>{preview.detected_chapters}</strong> chapter
              {preview.detected_chapters === 1 ? '' : 's'} ·{' '}
              <strong>{preview.total_stitched_seams}</strong> stitched seam
              {preview.total_stitched_seams === 1 ? '' : 's'}
              {preview.total_warnings > 0
                ? ` · ${preview.total_warnings} warning${preview.total_warnings === 1 ? '' : 's'}`
                : ''}
            </div>
            <div className="row" style={{ gap: 6 }}>
              <button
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
            <div style={{ overflowX: 'auto', maxHeight: 340, overflowY: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: 12.5,
                }}
              >
                <thead>
                  <tr
                    className="muted"
                    style={{
                      textAlign: 'left',
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <th style={{ padding: '6px 8px', width: 46 }}>#</th>
                    <th style={{ padding: '6px 8px' }}>Detected Title</th>
                    <th style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>
                      Sources
                    </th>
                    <th
                      style={{
                        padding: '6px 8px',
                        textAlign: 'right',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Words
                    </th>
                    <th
                      style={{
                        padding: '6px 8px',
                        textAlign: 'right',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Seams
                    </th>
                    <th style={{ padding: '6px 8px' }}>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.items.map((item) => (
                    <tr
                      key={item.serial}
                      style={{ borderBottom: '1px solid var(--border)' }}
                    >
                      <td className="muted" style={{ padding: '6px 8px' }}>
                        #{item.serial}
                      </td>
                      <td style={{ padding: '6px 8px' }}>
                        <div style={{ fontWeight: 500 }}>{item.title}</div>
                        {item.snippet && (
                          <div
                            className="muted"
                            style={{
                              fontSize: 11.5,
                              marginTop: 2,
                              maxWidth: 460,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.snippet}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>
                        <span className="pill">
                          {formatSourceRange(
                            item.source_start_serial,
                            item.source_end_serial,
                          )}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: '6px 8px',
                          textAlign: 'right',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.word_count.toLocaleString()}
                      </td>
                      <td
                        style={{
                          padding: '6px 8px',
                          textAlign: 'right',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.stitched_seams > 0 ? item.stitched_seams : '—'}
                      </td>
                      <td style={{ padding: '6px 8px' }}>
                        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                          {item.has_paraphrased && (
                            <span
                              className="pill"
                              style={{
                                color: 'var(--accent)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              <Sparkles size={11} />
                              Paraphrased
                            </span>
                          )}
                          {item.warnings.length > 0 ? (
                            <span
                              className="pill"
                              style={{
                                color: 'var(--warning, #d97706)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              <AlertTriangle size={11} />
                              {item.warnings.join('; ')}
                            </span>
                          ) : (
                            !item.has_paraphrased && <span className="muted">OK</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {mergedTotal > 0 ? (
        <>
          <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
            <span className="muted" style={{ fontSize: 12.5 }}>
              Showing {mergedOffset + 1}–
              {Math.min(mergedOffset + NOVEL_CHAPTER_PAGE_SIZE, mergedTotal)} of{' '}
              {mergedTotal}
            </span>
            <div className="row">
              <button
                className="btn btn-sm"
                disabled={mergedOffset === 0}
                onClick={onPrevPage}
              >
                Previous
              </button>
              <button
                className="btn btn-sm"
                disabled={mergedOffset + NOVEL_CHAPTER_PAGE_SIZE >= mergedTotal}
                onClick={onNextPage}
              >
                Next
              </button>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: 13,
              }}
            >
              <thead>
                <tr
                  className="muted"
                  style={{
                    textAlign: 'left',
                    borderBottom: '1px solid var(--border)',
                    fontSize: 12,
                  }}
                >
                  <th style={{ padding: '8px 10px', width: 52 }}>#</th>
                  <th style={{ padding: '8px 10px' }}>Title</th>
                  <th style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>
                    Source Sections
                  </th>
                  <th
                    style={{
                      padding: '8px 10px',
                      textAlign: 'right',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Words
                  </th>
                  <th
                    style={{
                      padding: '8px 10px',
                      textAlign: 'right',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Seams
                  </th>
                  <th style={{ padding: '8px 10px' }}>Status</th>
                  <th style={{ padding: '8px 10px', textAlign: 'right', width: 76 }}>
                    Copy
                  </th>
                </tr>
              </thead>
              <tbody>
                {mergedChapters.map((ch) => (
                  <tr
                    key={ch.id}
                    className="chapter-row"
                    style={{
                      display: 'table-row',
                      cursor: 'pointer',
                      borderBottom: '1px solid var(--border)',
                    }}
                    onClick={() => onOpenMergedChapter(ch.id)}
                  >
                    <td
                      className="muted"
                      style={{ padding: '9px 10px', fontSize: 12.5 }}
                    >
                      #{ch.serial}
                    </td>
                    <td style={{ padding: '9px 10px', fontWeight: 500 }}>
                      {ch.title}
                    </td>
                    <td style={{ padding: '9px 10px', whiteSpace: 'nowrap' }}>
                      <span className="pill">
                        {formatSourceRange(
                          ch.source_start_serial,
                          ch.source_end_serial,
                        )}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: '9px 10px',
                        textAlign: 'right',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {ch.word_count.toLocaleString()}
                    </td>
                    <td
                      style={{
                        padding: '9px 10px',
                        textAlign: 'right',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {ch.stitched_seams > 0 ? ch.stitched_seams : '—'}
                    </td>
                    <td style={{ padding: '9px 10px', whiteSpace: 'nowrap' }}>
                      <div className="row" style={{ gap: 6 }}>
                        {ch.has_paraphrased && (
                          <span
                            className="pill"
                            style={{
                              color: 'var(--accent)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <Sparkles size={11} />
                            Paraphrased
                          </span>
                        )}
                        {ch.warnings && ch.warnings.length > 0 ? (
                          <span
                            className="pill"
                            style={{
                              color: 'var(--warning, #d97706)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                            title={ch.warnings.join('; ')}
                          >
                            <AlertTriangle size={11} />
                            {ch.warnings.length} warning
                            {ch.warnings.length === 1 ? '' : 's'}
                          </span>
                        ) : (
                          <span
                            className="pill"
                            style={{
                              color: 'var(--success)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <BookOpen size={11} />
                            Read
                          </span>
                        )}
                      </div>
                    </td>
                    <td
                      style={{
                        padding: '9px 10px',
                        textAlign: 'right',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <button
                        className="btn btn-sm"
                        style={{ padding: '4px 8px' }}
                        disabled={copyingChapterId !== null}
                        title="Copy merged chapter as formatted RTF / rich text"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCopyMergedChapter(ch);
                        }}
                      >
                        {copyingChapterId === ch.id ? (
                          <Loader2 size={12} className="spin" />
                        ) : copiedChapterId === ch.id ? (
                          <Check size={12} style={{ color: 'var(--success)' }} />
                        ) : (
                          <Copy size={12} />
                        )}
                        {copiedChapterId === ch.id ? 'Copied' : 'Copy'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        !preview && (
          <div
            className="muted"
            style={{
              fontSize: 13,
              padding: '10px 0',
              textAlign: 'center',
            }}
          >
            No merged chapters yet. Pick a raw section range above and click{' '}
            <strong>Preview Merge</strong> to auto-detect chapter headings.
          </div>
        )
      )}
    </div>
  );
}
