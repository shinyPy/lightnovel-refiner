import type { Job } from './api';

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
