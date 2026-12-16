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
  translated_languages?: string[];
  has_translated_paraphrased?: boolean;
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
  is_localized?: boolean;
  has_paraphrased?: boolean;
  is_paraphrased?: boolean;
  paraphrase_job?: Job | null;
}

export type ChapterVersion = 'original' | 'paraphrased';

export interface PrepareChapterResponse {
  chapter_id: string;
  is_available: boolean;
  has_translation?: boolean;
  is_localized?: boolean;
  has_paraphrased: boolean;
  fetch_job?: Job | null;
  translate_job?: Job | null;
  translate_skipped_reason?: string | null;
  paraphrase_job?: Job | null;
  paraphrase_skipped_reason?: string | null;
}

export type NextChapterPrefetchStatus =
  | 'idle'
  | 'fetching'
  | 'translating'
  | 'paraphrasing'
  | 'ready'
  | 'error';

export interface MergedChapterSourceSpan {
  serial: number;
  start_para: number;
  end_para: number;
}

export interface MergedChapter {
  id: string;
  novel_id: string;
  serial: number;
  title: string;
  source_start_serial: number;
  source_end_serial: number;
  source_spans: MergedChapterSourceSpan[];
  stitched_seams: number;
  word_count: number;
  content_hash: string;
  warnings: string[];
  is_available?: boolean;
  has_paraphrased?: boolean;
  translated_languages?: string[];
  has_translated_paraphrased?: boolean;
}

export interface MergeChaptersRequest {
  start_serial?: number | null;
  end_serial?: number | null;
}

export interface MergedChapterPreviewItem {
  serial: number;
  title: string;
  detected_number?: number | null;
  source_start_serial: number;
  source_end_serial: number;
  source_spans: MergedChapterSourceSpan[];
  stitched_seams: number;
  word_count: number;
  warnings: string[];
  snippet: string;
  has_paraphrased?: boolean;
}

export interface MergeChaptersPreviewResponse {
  scanned_sections: number;
  skipped_sections: number;
  detected_chapters: number;
  total_stitched_seams: number;
  total_warnings: number;
  items: MergedChapterPreviewItem[];
}

export interface ReadMergedChapterResponse {
  novel: Novel;
  chapter: MergedChapter;
  job?: Job | null;
  content?: string | null;
  next_id?: string | null;
  previous_id?: string | null;
  language?: string | null;
  translation_engine?: string | null;
  is_localized?: boolean;
  word_count: number;
  has_paraphrased?: boolean;
  is_paraphrased?: boolean;
  paraphrase_job?: Job | null;
}

export interface ReadingProgress {
  novel_id: string;
  chapter_id: string;
  is_merged: boolean;
  chapter_serial?: number | null;
  chapter_title?: string | null;
  version: ChapterVersion;
  language?: string | null;
  block_index: number;
  block_offset_ratio: number;
  scroll_percent: number;
  updated_at: number;
}

export interface ReadingProgressUpdate {
  chapter_id: string;
  is_merged: boolean;
  chapter_serial?: number | null;
  chapter_title?: string | null;
  version: ChapterVersion;
  language?: string | null;
  block_index: number;
  block_offset_ratio: number;
  scroll_percent: number;
  updated_at?: number;
}

export interface ContinueReadingEntry extends ReadingProgress {
  novel: Novel;
}
