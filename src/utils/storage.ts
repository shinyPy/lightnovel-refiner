import type { ReaderTheme } from '@/types';

const STORAGE_KEYS = {
  TOKEN: 'lncrawl_ui_token',
  THEME: 'lncrawl_ui_theme',
  FONT_SIZE: 'lncrawl_ui_font_size',
} as const;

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

export function getStoredFontSize(fallback = 19): number {
  const saved = Number(localStorage.getItem(STORAGE_KEYS.FONT_SIZE));
  return saved >= 14 && saved <= 28 ? saved : fallback;
}

export function setStoredFontSize(size: number): void {
  localStorage.setItem(STORAGE_KEYS.FONT_SIZE, String(size));
}
