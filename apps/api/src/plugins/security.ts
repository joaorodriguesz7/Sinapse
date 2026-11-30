import fastifyCookie from '@fastify/cookie';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifyRateLimit from '@fastify/rate-limit';
import type { FastifyInstance } from 'fastify';
import { env, getAllowedOrigins } from '../config/env.js';
import { AppError } from '../domain/errors.js';

export async function registerSecurityPlugins(app: FastifyInstance): Promise<void> {
  const allowedOrigins = getAllowedOrigins();

  await app.register(fastifyHelmet, {
    contentSecurityPolicy: env.NODE_ENV === 'production' ? undefined : false,
  });

  await app.register(fastifyCors, {
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(
        new AppError('Origem não autorizada pela política de CORS.', 403, 'CORS_ORIGIN_REJECTED'),
        false,
      );
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await app.register(fastifyCookie, {
    secret: env.COOKIE_SECRET,
    parseOptions: {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      path: '/',
    },
  });

  await app.register(fastifyRateLimit, {
    max: 120,
    timeWindow: '1 minute',
  });
}
