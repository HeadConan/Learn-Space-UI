import { buildApiUrl } from './config';

export interface ApiRequestOptions {
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

/**
 * Shared JSON POST helper for backend endpoints.
 * Future local auth (e.g. Bearer token header injection) can be wired once here.
 */
export async function apiPost<TResponse, TBody = unknown>(
  path: string,
  body: TBody,
  options?: ApiRequestOptions
): Promise<TResponse> {
  const res = await fetch(buildApiUrl(path), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    body: JSON.stringify(body),
    signal: options?.signal,
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const serverMessage =
      payload && typeof payload === 'object' && 'error' in payload
        ? String((payload as { error?: unknown }).error || '')
        : '';
    throw new Error(serverMessage || `请求失败 (${res.status})`);
  }

  return payload as TResponse;
}
