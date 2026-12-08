export interface SourceItem {
  url: string;
  domain: string;
  crawler_id: string;
  version: number;
  md5: string;
  file_path: string;
  language: string;
  has_manga: boolean;
  can_login: boolean;
  can_search: boolean;
  has_mtl: boolean;
  request_rate_limit: number;
  total_commits: number;
  contributors: string[];
  github_url: string;
  total_novels: number;
  is_disabled: boolean;
  disable_reason?: string | null;
  tier?: string;
}
