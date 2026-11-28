import type { FastifyReply, FastifyRequest } from 'fastify';
import { env, getAllowedOrigins } from '../config/env.js';
import { AppError } from '../domain/errors.js';
import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME, verifyAccessToken } from '../lib/jwt.js';

export interface AuthenticatedUserContext {
  id: string;
  email: string;
  name: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AuthenticatedUserContext;
  }
}

function extractAccessToken(request: FastifyRequest): string | null {
  const cookieToken = request.cookies[ACCESS_COOKIE_NAME];
  if (cookieToken && cookieToken.trim().length > 0) {
    return cookieToken.trim();
  }

  const authHeader = request.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    return bearer.length > 0 ? bearer : null;
  }

  return null;
}

export async function requireAuth(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
  const token = extractAccessToken(request);
  if (!token) {
    throw new AppError('Autenticação necessária para acessar este recurso.', 401, 'UNAUTHORIZED');
  }

  try {
    const claims = await verifyAccessToken(token);
    request.authUser = {
      id: claims.sub,
      email: claims.email,
      name: claims.name,
    };
  } catch {
    throw new AppError('Sessão expirada ou token inválido.', 401, 'UNAUTHORIZED');
  }
}

/**
 * Proteção CSRF em profundidade para requisições autenticadas por cookies:
 * - quando o navegador envia Origin em mutações, garante que pertence à allowlist;
 * - em produção, se vier com cookie de sessão e sem Origin, exige o header X-Requested-With: Sinapse.
 */
export async function verifyCsrfOrigin(
  request: FastifyRequest,
  _reply: FastifyReply,
): Promise<void> {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return;
  }

  const origin = request.headers.origin;
  if (origin) {
    const allowed = getAllowedOrigins();
    if (!allowed.includes(origin)) {
      throw new AppError('Origem da requisição não permitida.', 403, 'CSRF_ORIGIN_REJECTED');
    }
    return;
  }

  const hasSessionCookie =
    Boolean(request.cookies[ACCESS_COOKIE_NAME]) ||
    Boolean(request.cookies[REFRESH_COOKIE_NAME]);

  if (env.NODE_ENV === 'production' && hasSessionCookie) {
    const requestedWith = request.headers['x-requested-with'];
    if (requestedWith !== 'Sinapse') {
      throw new AppError('Cabeçalho anti-CSRF ausente.', 403, 'CSRF_HEADER_REQUIRED');
    }
  }
}
