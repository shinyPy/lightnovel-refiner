export interface Paginated<T> {
  total: number;
  offset: number;
  limit: number;
  items: T[];
}

export interface Job {
  id: string;
  user_id?: string;
  parent_job_id?: string | null;
  type: number | string;
  domain?: string | null;
  priority?: number;
  status: number | string;
  is_done: boolean;
  is_running?: boolean | number;
  is_pending?: boolean | number;
  progress?: number;
  done: number;
  failed?: number;
  total: number;
  error?: string | null;
  job_title?: string | null;
  started_at?: number | null;
  finished_at?: number | null;
  created_at?: number;
  updated_at?: number;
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
