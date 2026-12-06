export const ROUTE_PATTERNS = {
  LIBRARY: '/',
  NOVEL: '/novels/:novelId',
  CHAPTER: '/chapters/:chapterId',
  MERGED_CHAPTER: '/merged-chapters/:mergedId',
} as const;

export const ROUTES = {
  library: () => '/' as const,
  novel: (novelId: string) => `/novels/${encodeURIComponent(novelId)}`,
  chapter: (chapterId: string) => `/chapters/${encodeURIComponent(chapterId)}`,
  mergedChapter: (mergedId: string) =>
    `/merged-chapters/${encodeURIComponent(mergedId)}`,
} as const;
