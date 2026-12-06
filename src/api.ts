import type {
  Artifact,
  Chapter,
  ChapterVersion,
  GlossaryTermOptionsResponse,
  Job,
  LoginResponse,
  Novel,
  Paginated,
  ParaphraseSettings,
  ParaphraseSettingsUpdate,
  ReadChapterResponse,
  SourceCookieStatus,
  User,
} from './types';

const TOKEN_KEY = 'lncrawl_ui_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function staticUrl(relativePath: string | null | undefined): string | null {
  if (!relativePath) return null;
  const token = getStoredToken();
  const clean = relativePath.replace(/^\/+/, '');
  const qs = token ? `?token=${encodeURIComponent(token)}` : '';
  return `/static/${clean}${qs}`;
}

export class ApiError extends Error {
  status: number;
  detail?: string;

  constructor(status: number, message: string, detail?: string) {
    super(detail ? `${message}: ${detail}` : message);
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = res.statusText || `HTTP ${res.status}`;
    let detail: string | undefined;
    try {
      const errData = await res.json();
      if (typeof errData?.error === 'string') message = errData.error;
      if (typeof errData?.detail === 'string') detail = errData.detail;
      else if (Array.isArray(errData?.detail)) {
        detail = errData.detail.map((d: { msg?: string }) => d.msg).join(', ');
      }
    } catch {
      // ignore JSON parse errors
    }
    if (res.status === 401) {
      setStoredToken(null);
    }
    throw new ApiError(res.status, message, detail);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const api = {
  login(email: string, password: string): Promise<LoginResponse> {
    return request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  getMe(): Promise<User> {
    return request<User>('/auth/me');
  },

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

  getNovelArtifacts(novelId: string): Promise<Artifact[]> {
    return request<Artifact[]>(`/novel/${encodeURIComponent(novelId)}/artifacts`);
  },

  getNovelGlossaries(novelId: string): Promise<Record<string, Record<string, string>>> {
    return request<Record<string, Record<string, string>>>(
      `/novel/${encodeURIComponent(novelId)}/glossaries`,
    );
  },

  updateNovelGlossary(
    novelId: string,
    language: string,
    terms: Record<string, string>,
  ): Promise<Record<string, string>> {
    const params = new URLSearchParams({ language });
    return request<Record<string, string>>(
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
};
