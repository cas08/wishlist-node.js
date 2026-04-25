export const API = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

const TOKEN_KEY = 'wishlist_token';
const TOKEN_EVENT = 'wishlist:token-change';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  window.dispatchEvent(new CustomEvent(TOKEN_EVENT));
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new CustomEvent(TOKEN_EVENT));
}

export function onTokenChange(handler: () => void): () => void {
  const listener = () => handler();
  window.addEventListener(TOKEN_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(TOKEN_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

export function resolveAssetUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/')) return `${API}${url}`;
  return `${API}/${url}`;
}

export interface ApiOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiOptions = {},
): Promise<ApiResult<T>> {
  const { body, headers, ...rest } = options;

  const finalHeaders = new Headers(headers as HeadersInit | undefined);
  const token = getToken();
  if (token) finalHeaders.set('Authorization', `Bearer ${token}`);

  let finalBody: BodyInit | undefined;
  if (body instanceof FormData) {
    finalBody = body;
  } else if (body !== undefined && body !== null) {
    if (!finalHeaders.has('Content-Type')) {
      finalHeaders.set('Content-Type', 'application/json');
    }
    finalBody = JSON.stringify(body);
  }

  const url = path.startsWith('http') ? path : `${API}${path}`;

  try {
    const res = await fetch(url, { ...rest, headers: finalHeaders, body: finalBody });
    const text = await res.text();
    let data: unknown = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }
    if (!res.ok) {
      const errMsg =
        (data && typeof data === 'object' && 'error' in data
          ? String((data as { error: unknown }).error)
          : res.statusText) || 'Request failed';
      return { ok: false, status: res.status, data: data as T | null, error: errMsg };
    }
    return { ok: true, status: res.status, data: data as T, error: null };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}
