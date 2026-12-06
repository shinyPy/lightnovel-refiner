export type ReaderTheme = 'light' | 'sepia' | 'dark';

export type ReaderFont = 'nunito' | 'roboto' | 'lora' | 'lexend' | 'dyslexic';

export type Route =
  | { view: 'library' }
  | { view: 'novel'; novelId: string }
  | { view: 'reader'; chapterId: string };
