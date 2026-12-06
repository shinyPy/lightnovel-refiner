import type { ReaderFont, ReaderTheme, ReaderWidth } from '@/types';

const STORAGE_KEYS = {
  TOKEN: 'lncrawl_ui_token',
  THEME: 'lncrawl_ui_theme',
  FONT_SIZE: 'lncrawl_ui_font_size',
  FONT_FAMILY: 'lncrawl_ui_font_family',
  LINE_HEIGHT: 'lncrawl_ui_line_height',
  SHOW_HIGHLIGHTS: 'lncrawl_ui_show_highlights',
  READER_WIDTH: 'lncrawl_ui_reader_width',
  LIBRARY_VIEW: 'lncrawl_ui_library_view',
  LIBRARY_SORT: 'lncrawl_ui_library_sort',
} as const;

const VALID_FONTS: readonly ReaderFont[] = [
  'nunito',
  'roboto',
  'lora',
  'lexend',
  'dyslexic',
];

export const DEFAULT_FONT_SIZE = 16;
export const DEFAULT_LINE_HEIGHT = 1.8;

export function getStoredToken(): string | null {
  return localStorage.getItem(STORAGE_KEYS.TOKEN);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(STORAGE_KEYS.TOKEN, token);
  } else {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
  }
}

export function getStoredTheme(): ReaderTheme {
  const saved = localStorage.getItem(STORAGE_KEYS.THEME);
  return saved === 'dark' || saved === 'sepia' || saved === 'light'
    ? saved
    : 'light';
}

export function setStoredTheme(theme: ReaderTheme): void {
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
}

export function getStoredFontSize(fallback = DEFAULT_FONT_SIZE): number {
  const saved = Number(localStorage.getItem(STORAGE_KEYS.FONT_SIZE));
  return saved >= 12 && saved <= 32 ? saved : fallback;
}

export function setStoredFontSize(size: number): void {
  localStorage.setItem(STORAGE_KEYS.FONT_SIZE, String(size));
}

export function getStoredFontFamily(fallback: ReaderFont = 'nunito'): ReaderFont {
  const saved = localStorage.getItem(STORAGE_KEYS.FONT_FAMILY) as ReaderFont | null;
  return saved && VALID_FONTS.includes(saved) ? saved : fallback;
}

export function setStoredFontFamily(font: ReaderFont): void {
  localStorage.setItem(STORAGE_KEYS.FONT_FAMILY, font);
}

export function getStoredLineHeight(fallback = DEFAULT_LINE_HEIGHT): number {
  const saved = Number(localStorage.getItem(STORAGE_KEYS.LINE_HEIGHT));
  return saved >= 1.2 && saved <= 2.5 ? Math.round(saved * 10) / 10 : fallback;
}

export function setStoredLineHeight(height: number): void {
  localStorage.setItem(STORAGE_KEYS.LINE_HEIGHT, String(height));
}

export function getStoredShowHighlights(fallback = true): boolean {
  const saved = localStorage.getItem(STORAGE_KEYS.SHOW_HIGHLIGHTS);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  return fallback;
}

export function setStoredShowHighlights(show: boolean): void {
  localStorage.setItem(STORAGE_KEYS.SHOW_HIGHLIGHTS, String(show));
}

export function getStoredReaderWidth(fallback: ReaderWidth = 'medium'): ReaderWidth {
  const saved = localStorage.getItem(STORAGE_KEYS.READER_WIDTH);
  return saved === 'narrow' || saved === 'medium' || saved === 'wide'
    ? saved
    : fallback;
}

export function setStoredReaderWidth(width: ReaderWidth): void {
  localStorage.setItem(STORAGE_KEYS.READER_WIDTH, width);
}

export function getStoredLibraryViewMode(
  fallback: 'grid' | 'list' = 'grid',
): 'grid' | 'list' {
  const saved = localStorage.getItem(STORAGE_KEYS.LIBRARY_VIEW);
  return saved === 'grid' || saved === 'list' ? saved : fallback;
}

export function setStoredLibraryViewMode(mode: 'grid' | 'list'): void {
  localStorage.setItem(STORAGE_KEYS.LIBRARY_VIEW, mode);
}

export function getStoredLibrarySort(
  fallback: 'updated' | 'title' | 'chapters' = 'updated',
): 'updated' | 'title' | 'chapters' {
  const saved = localStorage.getItem(STORAGE_KEYS.LIBRARY_SORT);
  return saved === 'updated' || saved === 'title' || saved === 'chapters'
    ? saved
    : fallback;
}

export function setStoredLibrarySort(
  sort: 'updated' | 'title' | 'chapters',
): void {
  localStorage.setItem(STORAGE_KEYS.LIBRARY_SORT, sort);
}
