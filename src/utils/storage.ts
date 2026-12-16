import type {
  ReaderFont,
  ReaderTheme,
  ReaderWidth,
  ReadingProgress,
} from '@/types';

const STORAGE_KEYS = {
  TOKEN: 'lncrawl_ui_token',
  THEME: 'lncrawl_ui_theme',
  FONT_SIZE: 'lncrawl_ui_font_size',
  FONT_FAMILY: 'lncrawl_ui_font_family',
  LINE_HEIGHT: 'lncrawl_ui_line_height',
  SHOW_HIGHLIGHTS: 'lncrawl_ui_show_highlights',
  GLOSSARY_ENABLED: 'lncrawl_ui_glossary_enabled',
  FIX_MISSING_BRACKETS: 'lncrawl_ui_fix_missing_brackets',
  FORMAT_SYSTEM_PANELS: 'lncrawl_ui_format_system_panels',
  AUTO_PREPARE_NEXT: 'lncrawl_ui_auto_prepare_next',
  READER_WIDTH: 'lncrawl_ui_reader_width',
  LIBRARY_VIEW: 'lncrawl_ui_library_view',
  LIBRARY_SORT: 'lncrawl_ui_library_sort',
  READING_PROGRESS: 'lncrawl_ui_reading_progress_v1',
} as const;

const MAX_LOCAL_PROGRESS_ENTRIES = 150;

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

export function getStoredGlossaryEnabled(fallback = true): boolean {
  const saved = localStorage.getItem(STORAGE_KEYS.GLOSSARY_ENABLED);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  return fallback;
}

export function setStoredGlossaryEnabled(enabled: boolean): void {
  localStorage.setItem(STORAGE_KEYS.GLOSSARY_ENABLED, String(enabled));
}

export function getStoredFixMissingBrackets(fallback = true): boolean {
  const saved = localStorage.getItem(STORAGE_KEYS.FIX_MISSING_BRACKETS);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  return fallback;
}

export function setStoredFixMissingBrackets(enabled: boolean): void {
  localStorage.setItem(STORAGE_KEYS.FIX_MISSING_BRACKETS, String(enabled));
}

export function getStoredFormatSystemPanels(fallback = true): boolean {
  const saved = localStorage.getItem(STORAGE_KEYS.FORMAT_SYSTEM_PANELS);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  return fallback;
}

export function setStoredFormatSystemPanels(enabled: boolean): void {
  localStorage.setItem(STORAGE_KEYS.FORMAT_SYSTEM_PANELS, String(enabled));
}

export function getStoredAutoPrepareNext(fallback = true): boolean {
  const saved = localStorage.getItem(STORAGE_KEYS.AUTO_PREPARE_NEXT);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  return fallback;
}

export function setStoredAutoPrepareNext(enabled: boolean): void {
  localStorage.setItem(STORAGE_KEYS.AUTO_PREPARE_NEXT, String(enabled));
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
  fallback: 'updated' | 'recent_read' | 'title' | 'chapters' = 'updated',
): 'updated' | 'recent_read' | 'title' | 'chapters' {
  const saved = localStorage.getItem(STORAGE_KEYS.LIBRARY_SORT);
  return saved === 'updated' ||
    saved === 'recent_read' ||
    saved === 'title' ||
    saved === 'chapters'
    ? saved
    : fallback;
}

export function setStoredLibrarySort(
  sort: 'updated' | 'recent_read' | 'title' | 'chapters',
): void {
  localStorage.setItem(STORAGE_KEYS.LIBRARY_SORT, sort);
}

type LocalProgressMap = Record<string, ReadingProgress>;

function readLocalProgressMap(): LocalProgressMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.READING_PROGRESS);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as LocalProgressMap;
  } catch {
    return {};
  }
}

function writeLocalProgressMap(map: LocalProgressMap): void {
  try {
    const entries = Object.entries(map);
    if (entries.length > MAX_LOCAL_PROGRESS_ENTRIES) {
      entries.sort((a, b) => (b[1]?.updated_at ?? 0) - (a[1]?.updated_at ?? 0));
      const trimmed: LocalProgressMap = {};
      for (const [k, v] of entries.slice(0, MAX_LOCAL_PROGRESS_ENTRIES)) {
        trimmed[k] = v;
      }
      localStorage.setItem(STORAGE_KEYS.READING_PROGRESS, JSON.stringify(trimmed));
      return;
    }
    localStorage.setItem(STORAGE_KEYS.READING_PROGRESS, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLocalReadingProgressByNovel(
  novelId: string,
): ReadingProgress | null {
  const map = readLocalProgressMap();
  return map[`novel:${novelId}`] ?? null;
}

export function getLocalReadingProgressByChapter(
  chapterId: string,
  isMerged: boolean,
): ReadingProgress | null {
  const map = readLocalProgressMap();
  return map[`${isMerged ? 'merged' : 'chapter'}:${chapterId}`] ?? null;
}

export function setLocalReadingProgress(progress: ReadingProgress): void {
  const map = readLocalProgressMap();
  const chapterKey = `${progress.is_merged ? 'merged' : 'chapter'}:${progress.chapter_id}`;
  map[chapterKey] = progress;
  if (progress.novel_id) {
    map[`novel:${progress.novel_id}`] = progress;
  }
  writeLocalProgressMap(map);
}
