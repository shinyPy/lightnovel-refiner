import { getStoredToken, setStoredToken } from '@/utils/storage';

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

export async function request<T>(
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
      const errData = (await res.json()) as {
        error?: unknown;
        detail?: unknown;
      };
      if (typeof errData?.error === 'string') message = errData.error;
      if (typeof errData?.detail === 'string') detail = errData.detail;
      else if (Array.isArray(errData?.detail)) {
        detail = errData.detail
          .map((d: { msg?: string }) => d.msg)
          .join(', ');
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
