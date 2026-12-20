const rawApiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '';
const rawWsBase = (import.meta.env.VITE_WS_BASE_URL as string | undefined) || '';

export const API_BASE_URL = rawApiBase.replace(/\/+$/, '');

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export function buildWsUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (rawWsBase) {
    return `${rawWsBase.replace(/\/+$/, '')}${normalizedPath}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${normalizedPath}`;
}
