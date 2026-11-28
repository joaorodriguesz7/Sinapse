import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { env } from '../config/env.js';
import type { createAuthController } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  apiErrorSchema,
  authResponseSchema,
  loginInputSchema,
  okResponseSchema,
  registerInputSchema,
} from '../schemas/api.schemas.js';

export async function registerAuthRoutes(
  app: FastifyInstance,
  controller: ReturnType<typeof createAuthController>,
): Promise<void> {
  const typedApp = app.withTypeProvider<ZodTypeProvider>();
  const authRateLimit = {
    rateLimit: {
      max: env.NODE_ENV === 'test' ? 1000 : 15,
      timeWindow: '1 minute',
    },
  };

  typedApp.post(
    '/api/v1/auth/register',
    {
      config: authRateLimit,
      schema: {
        summary: 'Cadastra novo estudante e inicia sessão via cookies HttpOnly',
        tags: ['Auth'],
        body: registerInputSchema,
        response: {
          201: authResponseSchema,
          400: apiErrorSchema,
          409: apiErrorSchema,
        },
      },
    },
    controller.register,
  );

  typedApp.post(
    '/api/v1/auth/login',
    {
      config: authRateLimit,
      schema: {
        summary: 'Autentica estudante por e-mail e senha',
        tags: ['Auth'],
        body: loginInputSchema,
        response: {
          200: authResponseSchema,
          401: apiErrorSchema,
        },
      },
    },
    controller.login,
  );

  typedApp.post(
    '/api/v1/auth/refresh',
    {
      config: authRateLimit,
      schema: {
        summary: 'Rotaciona o refresh token e renova o access token',
        tags: ['Auth'],
        response: {
          200: authResponseSchema,
          401: apiErrorSchema,
        },
      },
    },
    controller.refresh,
  );

  typedApp.post(
    '/api/v1/auth/logout',
    {
      schema: {
        summary: 'Revoga refresh token atual e limpa cookies de sessão',
        tags: ['Auth'],
        response: {
          200: okResponseSchema,
        },
      },
    },
    controller.logout,
  );

  typedApp.get(
    '/api/v1/auth/me',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Retorna o perfil e preferências do usuário autenticado',
        tags: ['Auth'],
        response: {
          200: authResponseSchema,
          401: apiErrorSchema,
        },
      },
    },
    controller.me,
  );
}
