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
    calendar: proxy as unknown as AppRepositories['calendar'],
    cycles: proxy as unknown as AppRepositories['cycles'],
    reviews: proxy as unknown as AppRepositories['reviews'],
    questions: proxy as unknown as AppRepositories['questions'],
    mistakes: proxy as unknown as AppRepositories['mistakes'],
  };
}

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const loggerConfig =
    options.logger === false
      ? false
      : {
          level: env.NODE_ENV === 'development' ? 'info' : 'warn',
          redact: {
            paths: [
              'req.headers.authorization',
              'req.headers.cookie',
              'res.headers["set-cookie"]',
              'body.password',
            ],
            censor: '[REDACTED]',
          },
        };

  const app = Fastify({
    logger:
      options.logger === true || options.logger === undefined
        ? env.NODE_ENV === 'test' && options.logger === undefined
          ? false
          : loggerConfig
        : false,
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.setErrorHandler(globalErrorHandler);

  await registerRequestContext(app);
  await registerSecurityPlugins(app);
  app.addHook('preValidation', verifyCsrfOrigin);
  if (env.ENABLE_SWAGGER) {
    await registerSwagger(app);
  }

  const prisma = getPrismaClient();
  const repositories =
    options.repositories ?? (prisma ? createPrismaRepositories(prisma) : createUnavailableRepositories());

  await registerRoutes(app, repositories);

  return app;
}
