import type {
  Artifact,
  Chapter,
  ChapterVersion,
  ContinueReadingEntry,
  GlossaryMap,
  GlossaryTermOptionsResponse,
  Job,
  LoginResponse,
  MergeChaptersPreviewResponse,
  MergeChaptersRequest,
  MergedChapter,
  Novel,
  Paginated,
  ParaphraseSettings,
  ParaphraseSettingsUpdate,
  ReadChapterResponse,
  ReadMergedChapterResponse,
  ReadingProgress,
  ReadingProgressUpdate,
  SourceCookieStatus,
  User,
  WtrLabGlossaryLink,
  WtrLabLinkPayload,
  WtrLabSearchResult,
} from '@/types';
import { request } from './client';

export const api = {
  // Auth
  login(email: string, password: string): Promise<LoginResponse> {
    return request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  getMe(): Promise<User> {
    return request<User>('/auth/me');
  },

  // Novels & Chapters
  listNovels(search = '', offset = 0, limit = 24): Promise<Paginated<Novel>> {
    const params = new URLSearchParams({
      search,
      offset: String(offset),
      limit: String(limit),
    });
    return request<Paginated<Novel>>(`/novels?${params.toString()}`);
  },

  getNovel(novelId: string): Promise<Novel> {
    return request<Novel>(`/novel/${encodeURIComponent(novelId)}`);
  },

  getNovelChapters(
    novelId: string,
    offset = 0,
    limit = 100,
  ): Promise<Paginated<Chapter>> {
    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(limit),
    });
    return request<Paginated<Chapter>>(
      `/novel/${encodeURIComponent(novelId)}/chapters?${params.toString()}`,
    );
  },

  // Merged Chapters (non-destructive virtual layer)
  getNovelMergedChapters(
    novelId: string,
    offset = 0,
    limit = 50,
  ): Promise<Paginated<MergedChapter>> {
    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(limit),
    });
    return request<Paginated<MergedChapter>>(
      `/novel/${encodeURIComponent(novelId)}/merged-chapters?${params.toString()}`,
    );
  },

  previewNovelMergedChapters(
    novelId: string,
    body?: MergeChaptersRequest,
  ): Promise<MergeChaptersPreviewResponse> {
    return request<MergeChaptersPreviewResponse>(
      `/novel/${encodeURIComponent(novelId)}/merged-chapters/preview`,
      {
        method: 'POST',
        body: JSON.stringify(body ?? {}),
      },
    );
  },

  applyNovelMergedChapters(
    novelId: string,
    body?: MergeChaptersRequest,
  ): Promise<MergedChapter[]> {
    return request<MergedChapter[]>(
      `/novel/${encodeURIComponent(novelId)}/merged-chapters/apply`,
      {
        method: 'POST',
        body: JSON.stringify(body ?? {}),
      },
    );
  },

  clearNovelMergedChapters(novelId: string): Promise<{ deleted: number }> {
    return request<{ deleted: number }>(
      `/novel/${encodeURIComponent(novelId)}/merged-chapters`,
      { method: 'DELETE' },
    );
  },

  readMergedChapter(
    mergedId: string,
    version?: ChapterVersion,
  ): Promise<ReadMergedChapterResponse> {
    const params = new URLSearchParams();
    if (version) {
      params.set('version', version);
    }
    const qs = params.toString();
    return request<ReadMergedChapterResponse>(
      `/chapter/merged/${encodeURIComponent(mergedId)}/read${qs ? `?${qs}` : ''}`,
    );
  },

  paraphraseMergedChapter(mergedId: string, force = false): Promise<Job> {
    const params = new URLSearchParams({ force: String(force) });
    return request<Job>(
      `/chapter/merged/${encodeURIComponent(mergedId)}/paraphrase?${params.toString()}`,
      { method: 'POST' },
    );
  },

  getNovelArtifacts(novelId: string): Promise<Artifact[]> {
    return request<Artifact[]>(`/novel/${encodeURIComponent(novelId)}/artifacts`);
  },

  // Glossaries
  getNovelGlossaries(novelId: string): Promise<Record<string, GlossaryMap>> {
    return request<Record<string, GlossaryMap>>(
      `/novel/${encodeURIComponent(novelId)}/glossaries`,
    );
  },

  updateNovelGlossary(
    novelId: string,
    language: string,
    terms: GlossaryMap,
  ): Promise<GlossaryMap> {
    const params = new URLSearchParams({ language });
    return request<GlossaryMap>(
      `/novel/${encodeURIComponent(novelId)}/glossary?${params.toString()}`,
      {
        method: 'PUT',
        body: JSON.stringify(terms),
      },
    );
  },

  getGlossaryTermOptions(
    novelId: string,
    term: string,
    language?: string,
  ): Promise<GlossaryTermOptionsResponse> {
    const params = new URLSearchParams({ term });
    if (language) {
      params.set('language', language);
    }
    return request<GlossaryTermOptionsResponse>(
      `/novel/${encodeURIComponent(novelId)}/glossary/options?${params.toString()}`,
    );
  },

  searchWtrLabNovels(query: string): Promise<WtrLabSearchResult[]> {
    const params = new URLSearchParams({ q: query });
    return request<WtrLabSearchResult[]>(`/novel/wtrlab/search?${params.toString()}`);
  },

  getWtrLabGlossaryLink(
    novelId: string,
    language?: string,
  ): Promise<WtrLabGlossaryLink> {
    const params = new URLSearchParams();
    if (language) {
      params.set('language', language);
    }
    const qs = params.toString();
    return request<WtrLabGlossaryLink>(
      `/novel/${encodeURIComponent(novelId)}/glossary/wtrlab-link${qs ? `?${qs}` : ''}`,
    );
  },

  linkWtrLabGlossary(
    novelId: string,
    payload: WtrLabLinkPayload,
    language?: string,
  ): Promise<WtrLabGlossaryLink> {
    const params = new URLSearchParams();
    if (language) {
      params.set('language', language);
    }
    const qs = params.toString();
    return request<WtrLabGlossaryLink>(
      `/novel/${encodeURIComponent(novelId)}/glossary/wtrlab-link${qs ? `?${qs}` : ''}`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  unlinkWtrLabGlossary(
    novelId: string,
    language?: string,
  ): Promise<WtrLabGlossaryLink> {
    const params = new URLSearchParams();
    if (language) {
      params.set('language', language);
    }
    const qs = params.toString();
    return request<WtrLabGlossaryLink>(
      `/novel/${encodeURIComponent(novelId)}/glossary/wtrlab-link${qs ? `?${qs}` : ''}`,
      { method: 'DELETE' },
    );
  },

  // Reader & Paraphrase
  readChapter(
    chapterId: string,
    autoFetch = true,
    version?: ChapterVersion,
  ): Promise<ReadChapterResponse> {
    const params = new URLSearchParams({ auto_fetch: String(autoFetch) });
    if (version) {
      params.set('version', version);
    }
    return request<ReadChapterResponse>(
      `/chapter/${encodeURIComponent(chapterId)}/read?${params.toString()}`,
    );
  },

  fetchChapter(chapterId: string, force = false): Promise<Job> {
    const params = new URLSearchParams({ force: String(force) });
    return request<Job>(
      `/chapter/${encodeURIComponent(chapterId)}/fetch?${params.toString()}`,
    );
  },

  paraphraseChapter(chapterId: string, force = false): Promise<Job> {
    const params = new URLSearchParams({ force: String(force) });
    return request<Job>(
      `/chapter/${encodeURIComponent(chapterId)}/paraphrase?${params.toString()}`,
      { method: 'POST' },
    );
  },

  // Settings
  getParaphraseSettings(): Promise<ParaphraseSettings> {
    return request<ParaphraseSettings>('/settings/paraphrase');
  },

  updateParaphraseSettings(
    body: ParaphraseSettingsUpdate,
  ): Promise<ParaphraseSettings> {
    return request<ParaphraseSettings>('/settings/paraphrase', {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  getNovelParaphraseSettings(novelId: string): Promise<ParaphraseSettings> {
    return request<ParaphraseSettings>(
      `/novel/${encodeURIComponent(novelId)}/paraphrase-settings`,
    );
  },

  updateNovelParaphraseSettings(
    novelId: string,
    body: ParaphraseSettingsUpdate,
  ): Promise<ParaphraseSettings> {
    return request<ParaphraseSettings>(
      `/novel/${encodeURIComponent(novelId)}/paraphrase-settings`,
      {
        method: 'PUT',
        body: JSON.stringify(body),
      },
    );
  },

  resetNovelParaphraseSettings(novelId: string): Promise<ParaphraseSettings> {
    return request<ParaphraseSettings>(
      `/novel/${encodeURIComponent(novelId)}/paraphrase-settings`,
      { method: 'DELETE' },
    );
  },

  getSourceCookieStatus(domain = 'wtr-lab.com'): Promise<SourceCookieStatus> {
    const params = new URLSearchParams({ domain });
    return request<SourceCookieStatus>(`/settings/source-cookie?${params.toString()}`);
  },

  updateSourceCookie(
    domain: string,
    cookie: string,
  ): Promise<SourceCookieStatus> {
    return request<SourceCookieStatus>('/settings/source-cookie', {
      method: 'PUT',
      body: JSON.stringify({ domain, cookie }),
    });
  },

  // Jobs & Artifacts
  createFetchNovelsJob(urls: string[], full = false): Promise<Job> {
    return request<Job>('/job/create/fetch-novels', {
      method: 'POST',
      body: JSON.stringify({ urls, full }),
    });
  },

  createFetchChaptersJob(chapters: string[]): Promise<Job> {
    return request<Job>('/job/create/fetch-chapters', {
      method: 'POST',
      body: JSON.stringify({ chapters }),
    });
  },

  createMakeArtifactsJob(
    novelId: string,
    formats: string[],
    useParaphrased = false,
  ): Promise<Job> {
    return request<Job>('/job/create/make-artifacts', {
      method: 'POST',
      body: JSON.stringify({
        novel_id: novelId,
        formats,
        use_paraphrased: useParaphrased,
      }),
    });
  },

  getJob(jobId: string): Promise<Job> {
    return request<Job>(`/job/${encodeURIComponent(jobId)}`);
  },

  getEnabledFormats(): Promise<string[]> {
    return request<string[]>('/artifact/enabled-formats');
  },

  // Reading Progress (cross-device sync)
  listReadingProgress(limit = 50): Promise<ContinueReadingEntry[]> {
    const params = new URLSearchParams({ limit: String(limit) });
    return request<ContinueReadingEntry[]>(
      `/read-history/progress?${params.toString()}`,
    );
  },

  getReadingProgress(novelId: string): Promise<ReadingProgress | null> {
    return request<ReadingProgress | null>(
      `/read-history/progress/${encodeURIComponent(novelId)}`,
    );
  },

  saveReadingProgress(
    novelId: string,
    body: ReadingProgressUpdate,
    keepalive = false,
  ): Promise<ReadingProgress> {
    return request<ReadingProgress>(
      `/read-history/progress/${encodeURIComponent(novelId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(body),
        keepalive,
      },
    );
  },
};
