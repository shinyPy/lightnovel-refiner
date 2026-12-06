import type { FormEvent } from 'react';
import { ClipboardPaste, Link2, Loader2, Plus, X } from 'lucide-react';
import { ChapterRangeInputs } from '@/components/ui/ChapterRangeInputs';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { Job } from '@/types';
import type { CrawlMode } from '../library.types';

interface CrawlNovelFormProps {
  crawlUrl: string;
  crawlMode: CrawlMode;
  customFrom: number;
  customTo: number;
  isBusy: boolean;
  onCrawlUrlChange: (url: string) => void;
  onCrawlModeChange: (mode: CrawlMode) => void;
  onCustomFromChange: (from: number) => void;
  onCustomToChange: (to: number) => void;
  onSubmit: (e: FormEvent) => void;
  onClose?: () => void;
}

export function CrawlNovelForm({
  crawlUrl,
  crawlMode,
  customFrom,
  customTo,
  isBusy,
  onCrawlUrlChange,
  onCrawlModeChange,
  onCustomFromChange,
  onCustomToChange,
  onSubmit,
  onClose,
}: CrawlNovelFormProps) {
  const canPaste =
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.readText === 'function';

  async function handlePaste() {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text) onCrawlUrlChange(text);
    } catch {
      // Clipboard permission denied or unavailable; user can paste manually.
    }
  }

  return (
    <form className="card crawl-panel stack" onSubmit={onSubmit}>
      <div className="crawl-panel-header">
        <div>
          <div className="crawl-panel-title">Crawl a Novel</div>
          <div className="muted">
            Paste a novel URL (e.g. wtr-lab.com) to fetch metadata and chapters
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            className="btn btn-sm btn-ghost crawl-close-btn"
            onClick={onClose}
            aria-label="Close crawl panel"
            title="Close"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className="crawl-input-row">
        <div className="input-with-icons crawl-url-wrap">
          <Link2 size={15} className="input-leading-icon" aria-hidden="true" />
          <input
            className="input input-has-leading input-has-trailing"
            type="url"
            inputMode="url"
            placeholder="https://wtr-lab.com/en/novel/..."
            value={crawlUrl}
            onChange={(e) => onCrawlUrlChange(e.target.value)}
            required
          />
          {crawlUrl ? (
            <button
              type="button"
              className="input-action-btn"
              onClick={() => onCrawlUrlChange('')}
              aria-label="Clear URL"
              title="Clear URL"
            >
              <X size={14} />
            </button>
          ) : (
            canPaste && (
              <button
                type="button"
                className="input-action-btn"
                onClick={() => void handlePaste()}
                aria-label="Paste URL from clipboard"
                title="Paste URL"
              >
                <ClipboardPaste size={14} />
              </button>
            )
          )}
        </div>

        <button
          className="btn btn-primary crawl-submit-btn"
          type="submit"
          disabled={isBusy}
        >
          {isBusy ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}
          <span>{isBusy ? 'Crawling...' : 'Crawl'}</span>
        </button>
      </div>

      <div className="crawl-options-row">
        <SegmentedControl<CrawlMode>
          value={crawlMode}
          onChange={onCrawlModeChange}
          ariaLabel="Chapter fetch mode"
          className="segmented-stretch-mobile"
          options={[
            { value: 'metadata', label: 'Metadata only' },
            { value: 'custom', label: 'Custom range' },
            { value: 'all', label: 'All chapters' },
          ]}
        />

        {crawlMode === 'custom' && (
          <ChapterRangeInputs
            from={customFrom}
            to={customTo}
            compact
            onChangeFrom={onCustomFromChange}
            onChangeTo={onCustomToChange}
          />
        )}
      </div>
    </form>
  );
}

interface CrawlProgressBannerProps {
  crawlingJob: Job | null;
  chapterBatchJob: Job | null;
}

export function CrawlProgressBanner({
  crawlingJob,
  chapterBatchJob,
}: CrawlProgressBannerProps) {
  const activeJob =
    crawlingJob && !crawlingJob.is_done
      ? { job: crawlingJob, label: 'Crawling novel metadata' }
      : chapterBatchJob && !chapterBatchJob.is_done
        ? { job: chapterBatchJob, label: 'Fetching chapters' }
        : null;

  if (!activeJob) return null;

  const { job, label } = activeJob;
  const total = job.total || 0;
  const done = job.done || 0;
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : null;

  return (
    <div className="card crawl-progress-banner" role="status" aria-live="polite">
      <div className="row-between" style={{ gap: 10 }}>
        <div className="row" style={{ gap: 8 }}>
          <Loader2 size={15} className="spin" style={{ color: 'var(--accent)' }} />
          <span style={{ fontWeight: 500, fontSize: 13.5 }}>{label}</span>
        </div>
        <span className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {done}/{total || '?'}
          {pct !== null ? ` (${pct}%)` : ''}
        </span>
      </div>
      <div className="crawl-progress-track">
        <div
          className={`crawl-progress-fill${pct === null ? ' is-indeterminate' : ''}`}
          style={pct !== null ? { width: `${Math.max(6, pct)}%` } : undefined}
        />
      </div>
    </div>
  );
}
