import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { healthController, metaController } from '../controllers/health.controller.js';
import { healthResponseSchema, metaResponseSchema } from '../schemas/api.schemas.js';

export async function registerHealthRoutes(app: FastifyInstance): Promise<void> {
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/health',
    {
      schema: {
        summary: 'Verificação de saúde da API e conectividade PostgreSQL',
        tags: ['System'],
        response: {
          200: healthResponseSchema,
        },
      },
    },
    healthController,
  );

  typedApp.get(
    '/api/v1/health',
    {
      schema: {
        summary: 'Verificação de saúde da API (v1)',
        tags: ['System'],
        response: {
          200: healthResponseSchema,
        },
      },
    },
    healthController,
  );

  typedApp.get(
    '/api/v1/meta',
    {
      schema: {
        summary: 'Metadados e capacidades da plataforma Sinapse',
        tags: ['System'],
        response: {
          200: metaResponseSchema,
        },
      },
    },
    metaController,
  );
}
