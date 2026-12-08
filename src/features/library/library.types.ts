export type CrawlMode = 'metadata' | 'custom' | 'all';

export type LibraryViewMode = 'grid' | 'list';

export type LibrarySort = 'updated' | 'recent_read' | 'title' | 'chapters';

export interface PendingChapterBatch {
  start: number;
  count: number;
}
