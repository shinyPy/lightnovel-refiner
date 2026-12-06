import type { GlossaryMap } from '@/types';

export function resolveGlossaryForLanguage(
  glossaries: Record<string, GlossaryMap>,
  language?: string | null,
): GlossaryMap {
  const langKey = language || 'en';
  return glossaries[langKey] || Object.values(glossaries)[0] || {};
}
