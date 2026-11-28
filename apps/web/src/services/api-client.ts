const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.trim() ?? '';

export const HAS_CONFIGURED_API = Boolean(API_BASE_URL) || !import.meta.env.PROD;

export async function apiRequest<T>(
  path: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = 2800, headers, ...rest } = init;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = API_BASE_URL ? `${API_BASE_URL.replace(/\/$/, '')}${path}` : path;
    const response = await fetch(url, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      credentials: 'include',
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      throw new Error('Unexpected non-JSON response');
    }

    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}
