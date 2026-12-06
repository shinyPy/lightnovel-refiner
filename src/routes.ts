export const ROUTE_PATTERNS = {
  LIBRARY: '/',
  NOVEL: '/novels/:novelId',
  CHAPTER: '/chapters/:chapterId',
} as const;

export const ROUTES = {
  library: () => '/' as const,
  novel: (novelId: string) => `/novels/${encodeURIComponent(novelId)}`,
  chapter: (chapterId: string) => `/chapters/${encodeURIComponent(chapterId)}`,
} as const;
