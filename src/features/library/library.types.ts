export type CrawlMode = 'metadata' | 'custom' | 'all';

export interface PendingChapterBatch {
  start: number;
  count: number;
}
