export type ReaderTheme = 'light' | 'sepia' | 'dark';

export type Route =
  | { view: 'library' }
  | { view: 'novel'; novelId: string }
  | { view: 'reader'; chapterId: string };
