import Fastify, { type FastifyInstance } from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { env } from './config/env.js';
import { AppError } from './domain/errors.js';
import { getPrismaClient } from './lib/prisma.js';
import { verifyCsrfOrigin } from './middlewares/auth.middleware.js';
import { globalErrorHandler } from './middlewares/error-handler.js';
import { registerRequestContext } from './middlewares/request-context.js';
import { registerSecurityPlugins } from './plugins/security.js';
import { registerSwagger } from './plugins/swagger.js';
import type { AppRepositories } from './repositories/contracts.js';
import { createPrismaRepositories } from './repositories/prisma/index.js';
import { registerRoutes } from './routes/index.js';

export interface BuildAppOptions {
  logger?: boolean;
  repositories?: AppRepositories;
}

function createUnavailableRepositories(): AppRepositories {
  const unavailable = (): never => {
    throw new AppError(
      'Banco de dados PostgreSQL não configurado. Defina DATABASE_URL e suba o container para usar rotas persistentes.',
      503,
      'DATABASE_UNAVAILABLE',
    );
  };
  const proxy = new Proxy({} as Record<string, () => never>, {
    get: () => unavailable,
  });
  return {
    auth: proxy as unknown as AppRepositories['auth'],
    subjects: proxy as unknown as AppRepositories['subjects'],
    sessions: proxy as unknown as AppRepositories['sessions'],
    goals: proxy as unknown as AppRepositories['goals'],
    onboarding: proxy as unknown as AppRepositories['onboarding'],
    dashboard: proxy as unknown as AppRepositories['dashboard'],
  };
}

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({
    logger:
      options.logger ??
      (env.NODE_ENV === 'development'
        ? {
            level: 'info',
          }
        : env.NODE_ENV !== 'test'),
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.setErrorHandler(globalErrorHandler);

  await registerRequestContext(app);
  await registerSecurityPlugins(app);
  app.addHook('preValidation', verifyCsrfOrigin);
  await registerSwagger(app);

  const prisma = getPrismaClient();
  const repositories =
    options.repositories ?? (prisma ? createPrismaRepositories(prisma) : createUnavailableRepositories());

  await registerRoutes(app, repositories);

  return app;
}
