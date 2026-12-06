export interface User {
  id: string;
  email: string;
  name?: string | null;
  role: string;
  tier: string;
  is_active: boolean;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface Paginated<T> {
  total: number;
  offset: number;
  limit: number;
  items: T[];
}

export interface Novel {
  id: string;
  url: string;
  domain: string;
  title: string;
  authors?: string | null;
  synopsis?: string | null;
  tags: string[];
  language?: string | null;
  cover_url?: string | null;
  cover_file?: string | null;
  cover_available?: boolean;
  chapter_count: number;
  volume_count: number;
  updated_at: number;
}

export interface Chapter {
  id: string;
  novel_id: string;
  volume_id?: string | null;
  serial: number;
  title: string;
  url: string;
  is_done: boolean;
  is_available?: boolean;
  has_paraphrased?: boolean;
}

export interface Job {
  id: string;
  type: number | string;
  status: number | string;
  is_done: boolean;
  is_running?: boolean;
  done: number;
  total: number;
  error?: string | null;
  job_title?: string | null;
  extra?: Record<string, unknown>;
}

export interface Artifact {
  id: string;
  novel_id: string;
  format: string;
  file_name: string;
  output_file: string;
  file_size?: number | null;
  is_available?: boolean;
  updated_at: number;
}

export interface ReadChapterResponse {
  novel: Novel;
  chapter: Chapter;
  job?: Job | null;
  content?: string | null;
  next_id?: string | null;
  previous_id?: string | null;
  language?: string | null;
  word_count?: number | null;
  translation_engine?: string | null;
  has_paraphrased?: boolean;
  is_paraphrased?: boolean;
  paraphrase_job?: Job | null;
}

export type ChapterVersion = 'original' | 'paraphrased';

export interface ProviderPreset {
  id: string;
  name: string;
  protocol: string;
  default_base_url: string;
  default_model: string;
  models: string[];
  requires_api_key: boolean;
}

export interface ConfiguredKeyInfo {
  has_key: boolean;
  source: 'saved' | 'env' | 'none';
  masked: string;
}

export interface ParaphraseSettings {
  provider: string;
  model: string;
  base_url: string;
  models: Record<string, string>;
  base_urls: Record<string, string>;
  system_prompt: string;
  default_system_prompt: string;
  temperature: number;
  max_chunk_chars: number;
  configured_keys: Record<string, ConfiguredKeyInfo>;
  presets: ProviderPreset[];
}

export interface ParaphraseSettingsUpdate {
  provider?: string;
  model?: string;
  base_url?: string;
  api_key?: string;
  clear_api_key?: boolean;
  system_prompt?: string;
  temperature?: number;
  max_chunk_chars?: number;
}

export interface SourceCookieStatus {
  domain: string;
  has_cookie: boolean;
  cookie_names: string[];
}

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

export type ReaderTheme = 'light' | 'sepia' | 'dark';
