import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { dashboardDemoController } from '../controllers/dashboard-demo.controller.js';
import {
  apiErrorSchema,
  dashboardDemoQuerySchema,
  dashboardSummarySchema,
} from '../schemas/api.schemas.js';

export async function registerDashboardDemoRoutes(app: FastifyInstance): Promise<void> {
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/api/v1/dashboard/demo',
    {
      schema: {
        summary: 'Retorna dados demonstrativos estruturados para o Dashboard Bento Grid',
        tags: ['Dashboard'],
        querystring: dashboardDemoQuerySchema,
        response: {
          200: dashboardSummarySchema,
          400: apiErrorSchema,
        },
      },
    },
    dashboardDemoController,
  );
}
