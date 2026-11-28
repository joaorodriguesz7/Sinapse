import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { createGoalController } from '../controllers/goal.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  apiErrorSchema,
  createGoalInputSchema,
  goalItemSchema,
  idParamSchema,
  okResponseSchema,
  updateGoalInputSchema,
} from '../schemas/api.schemas.js';

export async function registerGoalRoutes(
  app: FastifyInstance,
  controller: ReturnType<typeof createGoalController>,
): Promise<void> {
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/api/v1/goals',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Lista metas do usuário com progresso calculado sobre dados reais',
        tags: ['Goals'],
        response: {
          200: z.array(goalItemSchema),
          401: apiErrorSchema,
        },
      },
    },
    controller.list,
  );

  typedApp.post(
    '/api/v1/goals',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Cria uma nova meta de estudo',
        tags: ['Goals'],
        body: createGoalInputSchema,
        response: {
          201: goalItemSchema,
          400: apiErrorSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.create(req as never, reply),
  );

  typedApp.patch(
    '/api/v1/goals/:id',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Atualiza uma meta do usuário',
        tags: ['Goals'],
        params: idParamSchema,
        body: updateGoalInputSchema,
        response: {
          200: goalItemSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.update(req as never, reply),
  );

  typedApp.delete(
    '/api/v1/goals/:id',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Exclui uma meta do usuário',
        tags: ['Goals'],
        params: idParamSchema,
        response: {
          200: okResponseSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.remove(req as never, reply),
  );
}
