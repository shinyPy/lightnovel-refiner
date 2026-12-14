import { BookDown, Download, Loader2 } from 'lucide-react';
import { staticUrl } from '@/api';
import type { Artifact, Job } from '@/types';
import { LANGUAGE_OPTIONS, getLanguageLabel } from '@/utils/languages';

interface NovelExportCardProps {
  formats: string[];
  selectedFormat: string;
  useParaphrased: boolean;
  exportLanguage: string | null;
  availableLanguages: string[];
  exportJob: Job | null;
  artifacts: Artifact[];
  onFormatChange: (format: string) => void;
  onUseParaphrasedChange: (checked: boolean) => void;
  onExportLanguageChange: (lang: string | null) => void;
  onExport: () => void;
}

export function NovelExportCard({
  formats,
  selectedFormat,
  useParaphrased,
  exportLanguage,
  availableLanguages,
  exportJob,
  artifacts,
  onFormatChange,
  onUseParaphrasedChange,
  onExportLanguageChange,
  onExport,
}: NovelExportCardProps) {
  const isExporting = Boolean(exportJob && !exportJob.is_done);
  const availableArtifacts = artifacts.filter(
    (art) => art.is_available && Boolean(staticUrl(art.output_file)),
  );

  const exportProgress =
    isExporting && exportJob && exportJob.total > 0
      ? Math.min(100, Math.round((exportJob.done / exportJob.total) * 100))
      : null;

  return (
    <section className="card novel-export-card" aria-label="Export E-Book">
      <div className="novel-section-head">
        <div className="row" style={{ gap: 8 }}>
          <BookDown size={16} />
          <h2 className="novel-section-title">Export E-Book</h2>
        </div>
        <p className="muted novel-section-desc">
          Automatically applies your saved glossary terms to exported files.
        </p>
      </div>

      <label className="export-checkbox-row">
        <input
          type="checkbox"
          checked={useParaphrased}
          onChange={(e) => onUseParaphrasedChange(e.target.checked)}
        />
        <span>Use AI-paraphrased chapters when available</span>
      </label>

      <div className="stack" style={{ gap: 4 }}>
        <label className="muted" htmlFor="export-lang-select" style={{ fontSize: 12 }}>
          Export Language
        </label>
        <select
          id="export-lang-select"
          className="input"
          aria-label="Export language"
          value={exportLanguage ?? ''}
          onChange={(e) => onExportLanguageChange(e.target.value || null)}
          disabled={isExporting}
        >
          <option value="">Original Language</option>
          {LANGUAGE_OPTIONS.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.label}
              {availableLanguages.includes(opt.code) ? ' (translated)' : ''}
            </option>
          ))}
        </select>
        {exportLanguage && !availableLanguages.includes(exportLanguage) && (
          <span className="muted" style={{ fontSize: 11.5 }}>
            Chapters not yet translated into {getLanguageLabel(exportLanguage)} will fall back to original text.
          </span>
        )}
      </div>

      <div className="export-controls">
        <select
          className="input export-format-select"
          aria-label="Export format"
          value={selectedFormat}
          onChange={(e) => onFormatChange(e.target.value)}
          disabled={isExporting || formats.length === 0}
        >
          {formats.map((fmt) => (
            <option key={fmt} value={fmt}>
              {fmt.toUpperCase()}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn-primary export-build-btn"
          onClick={onExport}
          disabled={isExporting || formats.length === 0}
        >
          {isExporting ? (
            <Loader2 size={14} className="spin" />
          ) : (
            <Download size={14} />
          )}
          {isExporting ? 'Exporting...' : 'Build Export'}
        </button>
      </div>

      {isExporting && (
        <div className="novel-progress-box" role="status" aria-live="polite">
          <div className="row-between" style={{ fontSize: 12 }}>
            <span>Building {selectedFormat.toUpperCase()}...</span>
            {exportJob && exportJob.total > 0 && (
              <span className="muted">
                {exportJob.done}/{exportJob.total}
              </span>
            )}
          </div>
          <div className="novel-progress-track">
            <div
              className={`novel-progress-fill${
                exportProgress === null ? ' is-indeterminate' : ''
              }`}
              style={
                exportProgress !== null ? { width: `${exportProgress}%` } : undefined
              }
            />
          </div>
        </div>
      )}

      {availableArtifacts.length > 0 && (
        <div className="export-artifacts">
          <div className="export-artifacts-label muted">
            Ready to download ({availableArtifacts.length})
          </div>
          <div className="export-artifact-list">
            {availableArtifacts.map((art) => {
              const dl = staticUrl(art.output_file)!;
              return (
                <a
                  key={art.id}
                  href={dl}
                  download={art.file_name}
                  className="export-artifact-item"
                  title={`Download ${art.file_name}`}
                >
                  <span className="pill export-artifact-badge">
                    {art.format.toUpperCase()}
                  </span>
                  <span className="export-artifact-name">{art.file_name}</span>
                  <Download size={14} className="export-artifact-icon" />
                </a>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
