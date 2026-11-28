import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { createDashboardController } from '../controllers/dashboard.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  apiErrorSchema,
  dashboardDemoQuerySchema,
  dashboardSummarySchema,
} from '../schemas/api.schemas.js';

export async function registerDashboardRoutes(
  app: FastifyInstance,
  controller: ReturnType<typeof createDashboardController>,
): Promise<void> {
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/api/v1/dashboard',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Retorna indicadores reais do Dashboard Bento Grid para o usuário autenticado',
        tags: ['Dashboard'],
        querystring: dashboardDemoQuerySchema,
        response: {
          200: dashboardSummarySchema,
          401: apiErrorSchema,
        },
      },
    },
    (request, reply) => controller.getLive(request as never, reply),
  );
}
