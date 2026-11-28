import type { FastifyReply, FastifyRequest } from 'fastify';
import type { LoginInput, RegisterInput } from '@sinapse/shared';
import { env } from '../config/env.js';
import {
  ACCESS_COOKIE_NAME,
  ACCESS_TTL_SECONDS,
  REFRESH_COOKIE_NAME,
  REFRESH_TTL_MS,
} from '../lib/jwt.js';
import type { AuthService } from '../services/auth.service.js';

function setAuthCookies(reply: FastifyReply, accessToken: string, refreshToken: string) {
  const isProd = env.NODE_ENV === 'production';

  reply.setCookie(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: ACCESS_TTL_SECONDS,
  });

  reply.setCookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/api/v1/auth',
    maxAge: Math.floor(REFRESH_TTL_MS / 1000),
  });
}

function clearAuthCookies(reply: FastifyReply) {
  reply.clearCookie(ACCESS_COOKIE_NAME, { path: '/' });
  reply.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });
}

function extractRequestMeta(request: FastifyRequest) {
  return {
    userAgent: typeof request.headers['user-agent'] === 'string' ? request.headers['user-agent'] : null,
    ipAddress: request.ip ?? null,
  };
}

export function createAuthController(authService: AuthService) {
  return {
    async register(request: FastifyRequest<{ Body: RegisterInput }>, reply: FastifyReply) {
      const result = await authService.register(request.body, extractRequestMeta(request));
      setAuthCookies(reply, result.accessToken, result.refreshToken);
      return reply.status(201).send({ user: result.user });
    },

    async login(request: FastifyRequest<{ Body: LoginInput }>, reply: FastifyReply) {
      const result = await authService.login(request.body, extractRequestMeta(request));
      setAuthCookies(reply, result.accessToken, result.refreshToken);
      return reply.status(200).send({ user: result.user });
    },

    async refresh(request: FastifyRequest, reply: FastifyReply) {
      const rawRefresh = request.cookies[REFRESH_COOKIE_NAME];
      const result = await authService.refresh(rawRefresh, extractRequestMeta(request));
      setAuthCookies(reply, result.accessToken, result.refreshToken);
      return reply.status(200).send({ user: result.user });
    },

    async logout(request: FastifyRequest, reply: FastifyReply) {
      const rawRefresh = request.cookies[REFRESH_COOKIE_NAME];
      await authService.logout(rawRefresh);
      clearAuthCookies(reply);
      return reply.status(200).send({ ok: true });
    },

    async me(request: FastifyRequest, reply: FastifyReply) {
      const user = await authService.getMe(request.authUser!.id);
      return reply.status(200).send({ user });
    },
  };
}
