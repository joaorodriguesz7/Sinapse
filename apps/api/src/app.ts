import Fastify, { type FastifyInstance } from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { env } from './config/env.js';
import { globalErrorHandler } from './middlewares/error-handler.js';
import { registerRequestContext } from './middlewares/request-context.js';
import { registerSecurityPlugins } from './plugins/security.js';
import { registerSwagger } from './plugins/swagger.js';
import { registerRoutes } from './routes/index.js';

export interface BuildAppOptions {
  logger?: boolean;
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
  await registerSwagger(app);
  await registerRoutes(app);

  return app;
}
