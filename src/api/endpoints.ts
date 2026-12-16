import type {
  Artifact,
  Chapter,
  ChapterVersion,
  ConfigSection,
  ConfigUpdateRequest,
  ContinueReadingEntry,
  GlossaryMap,
  GlossaryTermOptionsResponse,
  Job,
  LibraryCreatePayload,
  LibraryItem,
  LibraryUpdatePayload,
  LoginResponse,
  MergeChaptersPreviewResponse,
  MergeChaptersRequest,
  MergedChapter,
  Novel,
  Paginated,
  ParaphraseSettings,
  ParaphraseSettingsUpdate,
  PrepareChapterResponse,
  ProxyItem,
  ReadChapterResponse,
  ReadMergedChapterResponse,
  ReadingProgress,
  ReadingProgressUpdate,
  SourceCookieStatus,
  SourceItem,
  TranslationSettings,
  TranslationSettingsUpdate,
  User,
  UserLibrary,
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

  updateMyName(name: string): Promise<boolean> {
    return request<boolean>('/auth/me/name', {
      method: 'PUT',
      body: JSON.stringify({ name }),
    });
  },

  updateMyPassword(oldPassword: string, newPassword: string): Promise<boolean> {
    return request<boolean>('/auth/me/password', {
      method: 'PUT',
      body: JSON.stringify({
        old_password: oldPassword,
        new_password: newPassword,
      }),
    });
  },

  updateNotificationSettings(
    emailAlerts: Record<number, number | boolean>,
  ): Promise<boolean> {
    return request<boolean>('/settings/notifications', {
      method: 'PUT',
      body: JSON.stringify({ email_alerts: emailAlerts }),
    });
  },

  // Admin Settings & Runner
  getRunnerStatus(): Promise<boolean> {
    return request<boolean>('/admin/runner/status');
  },

  startRunner(): Promise<boolean> {
    return request<boolean>('/admin/runner/start', { method: 'POST' });
  },

  stopRunner(): Promise<boolean> {
    return request<boolean>('/admin/runner/stop', { method: 'POST' });
  },

  updateCrawlerSources(): Promise<number> {
    return request<number>('/admin/update-sources', { method: 'POST' });
  },

  softRestartServer(): Promise<void> {
    return request<void>('/admin/soft-restart', { method: 'POST' });
  },

  listServerConfigs(): Promise<ConfigSection[]> {
    return request<ConfigSection[]>('/admin/configs');
  },

  patchServerConfigs(updates: ConfigUpdateRequest[]): Promise<void> {
    return request<void>('/admin/configs', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  listProxies(): Promise<ProxyItem[]> {
    return request<ProxyItem[]>('/admin/proxies');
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

  getNovel(novelId: string, language?: string | null): Promise<Novel> {
    const params = new URLSearchParams();
    if (language) params.set('language', language);
    const qs = params.toString();
    return request<Novel>(
      `/novel/${encodeURIComponent(novelId)}${qs ? `?${qs}` : ''}`,
    );
  },

  getNovelLanguages(novelId: string): Promise<string[]> {
    return request<string[]>(
      `/novel/${encodeURIComponent(novelId)}/languages`,
    );
  },

  translateNovel(
    novelId: string,
    language: string,
    force = false,
  ): Promise<Job> {
    const params = new URLSearchParams({ language, force: String(force) });
    return request<Job>(
      `/novel/${encodeURIComponent(novelId)}/translate?${params.toString()}`,
      { method: 'POST' },
    );
  },

  getNovelChapters(
    novelId: string,
    offset = 0,
    limit = 100,
    language?: string | null,
  ): Promise<Paginated<Chapter>> {
    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(limit),
    });
    if (language) params.set('language', language);
    return request<Paginated<Chapter>>(
      `/novel/${encodeURIComponent(novelId)}/chapters?${params.toString()}`,
    );
  },

  // Merged Chapters (non-destructive virtual layer)
  getNovelMergedChapters(
    novelId: string,
    offset = 0,
    limit = 50,
    language?: string | null,
  ): Promise<Paginated<MergedChapter>> {
    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(limit),
    });
    if (language) params.set('language', language);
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
    language?: string | null,
    autoFetch = true,
    applyGlossary = true,
  ): Promise<ReadMergedChapterResponse> {
    const params = new URLSearchParams({ auto_fetch: String(autoFetch) });
    if (version) {
      params.set('version', version);
    }
    if (language) {
      params.set('language', language);
    }
    if (!applyGlossary) {
      params.set('apply_glossary', 'false');
    }
    const qs = params.toString();
    return request<ReadMergedChapterResponse>(
      `/chapter/merged/${encodeURIComponent(mergedId)}/read${qs ? `?${qs}` : ''}`,
    );
  },

  translateMergedChapter(
    mergedId: string,
    language: string,
    force = false,
  ): Promise<Job> {
    const params = new URLSearchParams({ language, force: String(force) });
    return request<Job>(
      `/chapter/merged/${encodeURIComponent(mergedId)}/translate?${params.toString()}`,
      { method: 'POST' },
    );
  },

  paraphraseMergedChapter(
    mergedId: string,
    force = false,
    language?: string | null,
  ): Promise<Job> {
    const params = new URLSearchParams({ force: String(force) });
    if (language) {
      params.set('language', language);
    }
    return request<Job>(
      `/chapter/merged/${encodeURIComponent(mergedId)}/paraphrase?${params.toString()}`,
      { method: 'POST' },
    );
  },

  prepareMergedChapter(
    mergedId: string,
    paraphrase = true,
    language?: string | null,
  ): Promise<PrepareChapterResponse> {
    const params = new URLSearchParams({ paraphrase: String(paraphrase) });
    if (language) {
      params.set('language', language);
    }
    return request<PrepareChapterResponse>(
      `/chapter/merged/${encodeURIComponent(mergedId)}/prepare?${params.toString()}`,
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

  // Reader, Translation & Paraphrase
  readChapter(
    chapterId: string,
    autoFetch = true,
    version?: ChapterVersion,
    language?: string | null,
    applyGlossary = true,
  ): Promise<ReadChapterResponse> {
    const params = new URLSearchParams({ auto_fetch: String(autoFetch) });
    if (version) {
      params.set('version', version);
    }
    if (language) {
      params.set('language', language);
    }
    if (!applyGlossary) {
      params.set('apply_glossary', 'false');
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

  translateChapter(
    chapterId: string,
    language: string,
    force = false,
  ): Promise<Job> {
    const params = new URLSearchParams({ language, force: String(force) });
    return request<Job>(
      `/chapter/${encodeURIComponent(chapterId)}/translate?${params.toString()}`,
      { method: 'POST' },
    );
  },

  paraphraseChapter(
    chapterId: string,
    force = false,
    language?: string | null,
  ): Promise<Job> {
    const params = new URLSearchParams({ force: String(force) });
    if (language) {
      params.set('language', language);
    }
    return request<Job>(
      `/chapter/${encodeURIComponent(chapterId)}/paraphrase?${params.toString()}`,
      { method: 'POST' },
    );
  },

  prepareChapter(
    chapterId: string,
    paraphrase = true,
    language?: string | null,
  ): Promise<PrepareChapterResponse> {
    const params = new URLSearchParams({ paraphrase: String(paraphrase) });
    if (language) {
      params.set('language', language);
    }
    return request<PrepareChapterResponse>(
      `/chapter/${encodeURIComponent(chapterId)}/prepare?${params.toString()}`,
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

  getTranslationSettings(): Promise<TranslationSettings> {
    return request<TranslationSettings>('/settings/translation');
  },

  updateTranslationSettings(
    body: TranslationSettingsUpdate,
  ): Promise<TranslationSettings> {
    return request<TranslationSettings>('/settings/translation', {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  getNovelTranslationSettings(novelId: string): Promise<TranslationSettings> {
    return request<TranslationSettings>(
      `/novel/${encodeURIComponent(novelId)}/translation-settings`,
    );
  },

  updateNovelTranslationSettings(
    novelId: string,
    body: TranslationSettingsUpdate,
  ): Promise<TranslationSettings> {
    return request<TranslationSettings>(
      `/novel/${encodeURIComponent(novelId)}/translation-settings`,
      {
        method: 'PUT',
        body: JSON.stringify(body),
      },
    );
  },

  resetNovelTranslationSettings(novelId: string): Promise<TranslationSettings> {
    return request<TranslationSettings>(
      `/novel/${encodeURIComponent(novelId)}/translation-settings`,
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
    language?: string | null,
  ): Promise<Job> {
    return request<Job>('/job/create/make-artifacts', {
      method: 'POST',
      body: JSON.stringify({
        novel_id: novelId,
        formats,
        use_paraphrased: useParaphrased,
        ...(language ? { language } : {}),
      }),
    });
  },

  getJob(jobId: string): Promise<Job> {
    return request<Job>(`/job/${encodeURIComponent(jobId)}`);
  },

  listJobs(params: {
    offset?: number;
    limit?: number;
    type?: number;
    user_id?: string;
    status?: number;
    is_done?: boolean;
  } = {}): Promise<Paginated<Job>> {
    const qs = new URLSearchParams();
    if (params.offset != null) qs.set('offset', String(params.offset));
    if (params.limit != null) qs.set('limit', String(params.limit));
    if (params.type != null) qs.set('type', String(params.type));
    if (params.user_id) qs.set('user_id', params.user_id);
    if (params.status != null) qs.set('status', String(params.status));
    if (params.is_done != null) qs.set('is_done', String(params.is_done));
    const query = qs.toString();
    return request<Paginated<Job>>(`/jobs${query ? `?${query}` : ''}`);
  },

  cancelJob(jobId: string): Promise<boolean> {
    return request<boolean>(`/job/${encodeURIComponent(jobId)}/cancel`, {
      method: 'POST',
    });
  },

  replayJob(jobId: string): Promise<Job> {
    return request<Job>(`/job/${encodeURIComponent(jobId)}/replay`, {
      method: 'POST',
    });
  },

  deleteJob(jobId: string): Promise<boolean> {
    return request<boolean>(`/job/${encodeURIComponent(jobId)}`, {
      method: 'DELETE',
    });
  },

  // Libraries
  listMyLibraries(query = '', offset = 0, limit = 24): Promise<Paginated<UserLibrary>> {
    const qs = new URLSearchParams({
      query,
      offset: String(offset),
      limit: String(limit),
    });
    return request<Paginated<UserLibrary>>(`/library/my?${qs.toString()}`);
  },

  listPublicLibraries(query = '', offset = 0, limit = 24): Promise<Paginated<UserLibrary>> {
    const qs = new URLSearchParams({
      query,
      offset: String(offset),
      limit: String(limit),
    });
    return request<Paginated<UserLibrary>>(`/library/public?${qs.toString()}`);
  },

  listFavoriteLibraries(query = '', offset = 0, limit = 24): Promise<Paginated<UserLibrary>> {
    const qs = new URLSearchParams({
      query,
      offset: String(offset),
      limit: String(limit),
    });
    return request<Paginated<UserLibrary>>(`/library/favorites?${qs.toString()}`);
  },

  listFavoriteLibraryIds(): Promise<string[]> {
    return request<string[]>('/library/favorite/ids');
  },

  listMyLibraryItems(): Promise<LibraryItem[]> {
    return request<LibraryItem[]>('/library/my/list');
  },

  createLibrary(payload: LibraryCreatePayload): Promise<UserLibrary> {
    return request<UserLibrary>('/library', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getLibrary(libraryId: string): Promise<UserLibrary> {
    return request<UserLibrary>(`/library/${encodeURIComponent(libraryId)}`);
  },

  updateLibrary(
    libraryId: string,
    payload: LibraryUpdatePayload,
  ): Promise<UserLibrary> {
    return request<UserLibrary>(`/library/${encodeURIComponent(libraryId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteLibrary(libraryId: string): Promise<boolean> {
    return request<boolean>(`/library/${encodeURIComponent(libraryId)}`, {
      method: 'DELETE',
    });
  },

  listLibraryNovels(
    libraryId: string,
    offset = 0,
    limit = 48,
  ): Promise<Paginated<Novel>> {
    const qs = new URLSearchParams({
      offset: String(offset),
      limit: String(limit),
    });
    return request<Paginated<Novel>>(
      `/library/${encodeURIComponent(libraryId)}/novels?${qs.toString()}`,
    );
  },

  addNovelToLibrary(libraryId: string, novelId: string): Promise<boolean> {
    return request<boolean>(
      `/library/${encodeURIComponent(libraryId)}/novel/${encodeURIComponent(novelId)}`,
      { method: 'PUT' },
    );
  },

  removeNovelFromLibrary(libraryId: string, novelId: string): Promise<boolean> {
    return request<boolean>(
      `/library/${encodeURIComponent(libraryId)}/novels/${encodeURIComponent(novelId)}`,
      { method: 'DELETE' },
    );
  },

  favoriteLibrary(libraryId: string): Promise<boolean> {
    return request<boolean>(
      `/library/${encodeURIComponent(libraryId)}/favorite`,
      { method: 'PUT' },
    );
  },

  unfavoriteLibrary(libraryId: string): Promise<boolean> {
    return request<boolean>(
      `/library/${encodeURIComponent(libraryId)}/favorite`,
      { method: 'DELETE' },
    );
  },

  // Crawler Sources
  listCrawlerSources(skipRejected = false): Promise<SourceItem[]> {
    const qs = new URLSearchParams({ skip_rejected: String(skipRejected) });
    return request<SourceItem[]>(`/sources?${qs.toString()}`);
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
