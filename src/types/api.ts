export interface Paginated<T> {
  total: number;
  offset: number;
  limit: number;
  items: T[];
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
