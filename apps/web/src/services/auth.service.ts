import type { AuthResponse, AuthUser, LoginInput, RegisterInput } from '@sinapse/shared';
import { apiRequest, HAS_CONFIGURED_API } from './api-client';

export async function registerUser(input: RegisterInput): Promise<AuthUser> {
  const res = await apiRequest<AuthResponse>('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.user;
}

export async function loginUser(input: LoginInput): Promise<AuthUser> {
  const res = await apiRequest<AuthResponse>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.user;
}

export async function logoutUser(): Promise<void> {
  if (!HAS_CONFIGURED_API) return;
  try {
    await apiRequest<{ ok: boolean }>('/api/v1/auth/logout', {
      method: 'POST',
      body: '{}',
    });
  } catch {
    // Limpeza local prossegue mesmo se a API estiver indisponível
  }
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  if (!HAS_CONFIGURED_API) return null;
  try {
    const res = await apiRequest<AuthResponse>('/api/v1/auth/me', {
      timeoutMs: 8000,
    });
    return res.user;
  } catch {
    return null;
  }
}
