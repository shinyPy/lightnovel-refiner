import { Download, Loader2 } from 'lucide-react';
import { staticUrl } from '@/api';
import type { Artifact, Job } from '@/types';

interface NovelExportCardProps {
  formats: string[];
  selectedFormat: string;
  useParaphrased: boolean;
  exportJob: Job | null;
  artifacts: Artifact[];
  onFormatChange: (format: string) => void;
  onUseParaphrasedChange: (checked: boolean) => void;
  onExport: () => void;
}

export function NovelExportCard({
  formats,
  selectedFormat,
  useParaphrased,
  exportJob,
  artifacts,
  onFormatChange,
  onUseParaphrasedChange,
  onExport,
}: NovelExportCardProps) {
  const isExporting = Boolean(exportJob && !exportJob.is_done);

  return (
    <div className="card stack">
      <div className="row-between" style={{ flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 15 }}>Export E-Book</div>
          <div className="muted">
            Exports automatically resolve glossary spans using your saved terms.
          </div>
          <label
            className="row"
            style={{
              marginTop: 8,
              gap: 6,
              fontSize: 13,
              cursor: 'pointer',
              width: 'fit-content',
            }}
          >
            <input
              type="checkbox"
              checked={useParaphrased}
              onChange={(e) => onUseParaphrasedChange(e.target.checked)}
            />
            <span>Use AI-paraphrased chapters when available</span>
          </label>
        </div>

        <div className="export-controls">
          <select
            className="input"
            style={{ width: 'auto', minWidth: 110 }}
            value={selectedFormat}
            onChange={(e) => onFormatChange(e.target.value)}
          >
            {formats.map((fmt) => (
              <option key={fmt} value={fmt}>
                {fmt.toUpperCase()}
              </option>
            ))}
          </select>
          <button
            className="btn btn-primary"
            onClick={onExport}
            disabled={isExporting}
          >
            {isExporting ? <Loader2 size={14} /> : <Download size={14} />}
            {isExporting ? 'Exporting...' : 'Build Export'}
          </button>
        </div>
      </div>

      {artifacts.length > 0 && (
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {artifacts.map((art) => {
            const dl = staticUrl(art.output_file);
            if (!dl || !art.is_available) return null;
            return (
              <a
                key={art.id}
                href={dl}
                download={art.file_name}
                className="btn btn-sm"
              >
                <Download size={13} />
                {art.format.toUpperCase()} ({art.file_name})
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
