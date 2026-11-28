import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { createAnalyticsController } from '../controllers/analytics.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  analyticsQuerySchema,
  analyticsResponseSchema,
  apiErrorSchema,
} from '../schemas/api.schemas.js';

export async function registerAnalyticsRoutes(
  app: FastifyInstance,
  controller: ReturnType<typeof createAnalyticsController>,
): Promise<void> {
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/api/v1/analytics',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Retorna série completa de gráficos, heatmap, radar e indicadores de desempenho',
        tags: ['Analytics'],
        querystring: analyticsQuerySchema,
        response: {
          200: analyticsResponseSchema,
          401: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.get(req as never, reply),
  );
}
