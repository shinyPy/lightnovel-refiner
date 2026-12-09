export const ROUTE_PATTERNS = {
  NOVELS: '/',
  LIBRARY: '/',
  LIBRARIES: '/libraries',
  LIBRARY_DETAIL: '/libraries/:libraryId',
  REQUESTS: '/requests',
  SOURCES: '/sources',
  SETTINGS: '/settings',
  NOVEL: '/novels/:novelId',
  CHAPTER: '/chapters/:chapterId',
  MERGED_CHAPTER: '/merged-chapters/:mergedId',
} as const;

export const ROUTES = {
  novels: () => '/' as const,
  library: () => '/' as const,
  libraries: () => '/libraries' as const,
  libraryDetail: (libraryId: string) =>
    `/libraries/${encodeURIComponent(libraryId)}`,
  requests: () => '/requests' as const,
  sources: () => '/sources' as const,
  settings: () => '/settings' as const,
  novel: (novelId: string) => `/novels/${encodeURIComponent(novelId)}`,
  chapter: (chapterId: string) => `/chapters/${encodeURIComponent(chapterId)}`,
  mergedChapter: (mergedId: string) =>
    `/merged-chapters/${encodeURIComponent(mergedId)}`,
} as const;
