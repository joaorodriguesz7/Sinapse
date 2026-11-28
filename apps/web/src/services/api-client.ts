const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.trim() ?? '';

export const HAS_CONFIGURED_API = Boolean(API_BASE_URL) || !import.meta.env.PROD;

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode: number, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

let refreshInFlight: Promise<boolean> | null = null;

async function attemptTokenRefresh(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const url = API_BASE_URL
        ? `${API_BASE_URL.replace(/\/$/, '')}/api/v1/auth/refresh`
        : '/api/v1/auth/refresh';
      const response = await fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'Sinapse',
        },
        body: '{}',
      });
      return response.ok;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit & { timeoutMs?: number; skipRefreshRetry?: boolean } = {},
): Promise<T> {
  const { timeoutMs = 4500, headers, skipRefreshRetry = false, ...rest } = init;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = API_BASE_URL ? `${API_BASE_URL.replace(/\/$/, '')}${path}` : path;
    const response = await fetch(url, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'Sinapse',
        ...headers,
      },
      credentials: 'include',
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');

    if (
      response.status === 401 &&
      !skipRefreshRetry &&
      !path.includes('/auth/refresh') &&
      !path.includes('/auth/login') &&
      !path.includes('/auth/register')
    ) {
      const refreshed = await attemptTokenRefresh();
      if (refreshed) {
        return apiRequest<T>(path, { ...init, skipRefreshRetry: true });
      }
    }

    if (!response.ok) {
      if (isJson) {
        const errBody = (await response.json()) as {
          message?: string;
          code?: string;
        };
        throw new ApiClientError(
          errBody.message ?? `Erro HTTP ${response.status}`,
          response.status,
          errBody.code ?? 'API_ERROR',
        );
      }
      throw new ApiClientError(`HTTP ${response.status}`, response.status);
    }

    if (!isJson) {
      throw new ApiClientError('Resposta inesperada do servidor (não JSON)', response.status);
    }

    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}
