export interface ModelPresetInfo {
  id: string;
  tier: 'free' | 'paid' | 'local' | string;
  description: string;
}

export interface ProviderPreset {
  id: string;
  name: string;
  protocol: string;
  default_base_url: string;
  default_model: string;
  models: string[];
  model_info?: ModelPresetInfo[];
  requires_api_key: boolean;
}

export interface ConfiguredKeyInfo {
  has_key: boolean;
  source: 'saved' | 'env' | 'local' | 'none';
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
  has_override?: boolean;
  novel_id?: string | null;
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

export type TranslationEngine = 'auto' | 'llm' | 'embedded';
export type TranslationMode = 'localize' | 'literal';

export interface TranslationSettings {
  engine: TranslationEngine;
  mode: TranslationMode;
  default_target_language: string;
  inherit_paraphrase_model: boolean;
  auto_extract_glossary: boolean;
  provider: string;
  model: string;
  base_url: string;
  models: Record<string, string>;
  base_urls: Record<string, string>;
  system_prompt: string;
  default_system_prompt: string;
  default_localize_prompt: string;
  default_literal_prompt: string;
  temperature: number;
  max_chunk_chars: number;
  configured_keys: Record<string, ConfiguredKeyInfo>;
  presets: ProviderPreset[];
  embedded_enabled: boolean;
  has_override?: boolean;
  novel_id?: string | null;
}

export interface TranslationSettingsUpdate {
  engine?: TranslationEngine;
  mode?: TranslationMode;
  default_target_language?: string;
  inherit_paraphrase_model?: boolean;
  auto_extract_glossary?: boolean;
  provider?: string;
  model?: string;
  base_url?: string;
  system_prompt?: string;
  temperature?: number;
  max_chunk_chars?: number;
}

export interface SourceCookieStatus {
  domain: string;
  has_cookie: boolean;
  cookie_names: string[];
}

export interface ConfigProperty {
  key: string;
  display_name: string;
  description: string;
  value_kind: string;
  value?: unknown;
  sensitive: boolean;
}

export interface ConfigSection {
  key: string;
  display_name: string;
  description: string;
  properties: ConfigProperty[];
}

export interface ConfigUpdateRequest {
  section: string;
  key: string;
  value: unknown;
}

export interface ProxyItem {
  id: string;
  url: string;
  kind: string;
  label: string;
  enabled: boolean;
  api_url: string;
  has_token: boolean;
  clears_reputation: boolean;
  retired: boolean;
  returns_in: number;
  origins: number;
}
