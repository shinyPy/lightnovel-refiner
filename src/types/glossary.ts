export type GlossaryMap = Record<string, string>;

export interface GlossaryTermOption {
  to: string;
  userCount: number;
}

export interface GlossaryTermOptionsResponse {
  raw_term: string;
  default_term?: string | null;
  current_term?: string | null;
  options: GlossaryTermOption[];
}

export type WtrLabGlossaryMode = 'highlight' | 'replace';

export interface WtrLabSearchResult {
  raw_id: string;
  slug: string;
  url: string;
  title: string;
  author: string;
  chapter_count: number;
  status: string;
}

export interface WtrLabGlossarySourceMeta {
  source_id: string;
  type: 'generic' | 'raw' | string;
  id: string;
  title: string;
  term_count: number;
}

export interface WtrLabGlossaryLink {
  linked: boolean;
  native_wtrlab: boolean;
  raw_id?: string | null;
  url?: string | null;
  title?: string | null;
  mode: WtrLabGlossaryMode;
  glossaries: WtrLabGlossarySourceMeta[];
  alias_count: number;
  term_count: number;
  synced_at?: number | null;
}

export interface WtrLabLinkPayload {
  url_or_raw_id: string;
  mode?: WtrLabGlossaryMode;
  title?: string | null;
  force_refresh?: boolean;
}
