export type CrawlMode = 'metadata' | 'custom' | 'all';

export type LibraryViewMode = 'grid' | 'list';

export type LibrarySort = 'updated' | 'title' | 'chapters';

export interface PendingChapterBatch {
  start: number;
  count: number;
}
