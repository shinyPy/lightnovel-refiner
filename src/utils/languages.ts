export interface LanguageOption {
  code: string;
  label: string;
  short: string;
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'id', label: 'Indonesian', short: 'ID' },
  { code: 'zh-cn', label: 'Chinese (Simplified)', short: 'ZH-CN' },
  { code: 'zh-tw', label: 'Chinese (Traditional)', short: 'ZH-TW' },
  { code: 'ja', label: 'Japanese', short: 'JA' },
  { code: 'ko', label: 'Korean', short: 'KO' },
  { code: 'es', label: 'Spanish', short: 'ES' },
  { code: 'fr', label: 'French', short: 'FR' },
  { code: 'de', label: 'German', short: 'DE' },
  { code: 'pt', label: 'Portuguese', short: 'PT' },
  { code: 'ru', label: 'Russian', short: 'RU' },
  { code: 'vi', label: 'Vietnamese', short: 'VI' },
  { code: 'th', label: 'Thai', short: 'TH' },
  { code: 'tr', label: 'Turkish', short: 'TR' },
  { code: 'ar', label: 'Arabic', short: 'AR' },
  { code: 'hi', label: 'Hindi', short: 'HI' },
  { code: 'bn', label: 'Bangla', short: 'BN' },
  { code: 'ur', label: 'Urdu', short: 'UR' },
  { code: 'zh', label: 'Chinese', short: 'ZH' },
] as const;

export function getLanguageLabel(code?: string | null): string {
  if (!code) return 'Original';
  const norm = code.toLowerCase();
  return (
    LANGUAGE_OPTIONS.find((opt) => opt.code === norm)?.label ??
    code.toUpperCase()
  );
}

export function getLanguageShort(code?: string | null): string {
  if (!code) return 'Orig';
  const norm = code.toLowerCase();
  return (
    LANGUAGE_OPTIONS.find((opt) => opt.code === norm)?.short ??
    code.toUpperCase()
  );
}
