import type { FormEvent } from 'react';
import { Loader2, Plus } from 'lucide-react';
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
  crawlingJob: Job | null;
  chapterBatchJob: Job | null;
  onCrawlUrlChange: (url: string) => void;
  onCrawlModeChange: (mode: CrawlMode) => void;
  onCustomFromChange: (from: number) => void;
  onCustomToChange: (to: number) => void;
  onSubmit: (e: FormEvent) => void;
}

export function CrawlNovelForm({
  crawlUrl,
  crawlMode,
  customFrom,
  customTo,
  isBusy,
  crawlingJob,
  chapterBatchJob,
  onCrawlUrlChange,
  onCrawlModeChange,
  onCustomFromChange,
  onCustomToChange,
  onSubmit,
}: CrawlNovelFormProps) {
  return (
    <form className="card stack" onSubmit={onSubmit}>
      <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 15 }}>Crawl a Novel</div>
          <div className="muted">
            Paste a novel URL (e.g. wtr-lab.com) to fetch metadata and chapters
          </div>
        </div>

        <SegmentedControl<CrawlMode>
          value={crawlMode}
          onChange={onCrawlModeChange}
          ariaLabel="Chapter fetch mode"
          options={[
            { value: 'metadata', label: 'Metadata only' },
            { value: 'custom', label: 'Custom' },
            { value: 'all', label: 'All chapters' },
          ]}
        />
      </div>

      {crawlMode === 'custom' && (
        <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
          <ChapterRangeInputs
            from={customFrom}
            to={customTo}
            onChangeFrom={onCustomFromChange}
            onChangeTo={onCustomToChange}
          />
        </div>
      )}

      <div className="crawl-input-row">
        <input
          className="input"
          placeholder="https://wtr-lab.com/en/novel/..."
          value={crawlUrl}
          onChange={(e) => onCrawlUrlChange(e.target.value)}
          required
        />
        <button className="btn btn-primary" type="submit" disabled={isBusy}>
          {isBusy ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}
          Crawl
        </button>
      </div>

      {crawlingJob && !crawlingJob.is_done && (
        <div className="muted">
          Crawling novel metadata ({crawlingJob.done}/{crawlingJob.total || '?'})...
        </div>
      )}
      {chapterBatchJob && !chapterBatchJob.is_done && (
        <div className="muted">
          Fetching chapters ({chapterBatchJob.done}/{chapterBatchJob.total || '?'})...
        </div>
      )}
    </form>
  );
}
