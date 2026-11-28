import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { createStudyCycleController } from '../controllers/study-cycle.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  advanceStudyCycleSchema,
  apiErrorSchema,
  createStudyCycleSchema,
  idParamSchema,
  okResponseSchema,
  studyCycleSchema,
  updateStudyCycleSchema,
} from '../schemas/api.schemas.js';

export async function registerStudyCycleRoutes(
  app: FastifyInstance,
  controller: ReturnType<typeof createStudyCycleController>,
): Promise<void> {
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/api/v1/cycles',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Lista os ciclos de estudo do usuário e o ponto atual de retomada',
        tags: ['StudyCycles'],
        response: {
          200: z.array(studyCycleSchema),
          401: apiErrorSchema,
        },
      },
    },
    controller.list,
  );

  typedApp.post(
    '/api/v1/cycles',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Cria um novo ciclo ponderado de estudos e define-o como ativo',
        tags: ['StudyCycles'],
        body: createStudyCycleSchema,
        response: {
          201: studyCycleSchema,
          400: apiErrorSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.create(req as never, reply),
  );

  typedApp.patch(
    '/api/v1/cycles/:id',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Atualiza ordem, pesos, meta semanal ou status ativo de um ciclo',
        tags: ['StudyCycles'],
        params: idParamSchema,
        body: updateStudyCycleSchema,
        response: {
          200: studyCycleSchema,
          400: apiErrorSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.update(req as never, reply),
  );

  typedApp.post(
    '/api/v1/cycles/:id/advance',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Conclui a etapa atual do ciclo e avança o ponteiro para a próxima disciplina',
        tags: ['StudyCycles'],
        params: idParamSchema,
        body: advanceStudyCycleSchema.optional(),
        response: {
          200: studyCycleSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.advance(req as never, reply),
  );

  typedApp.delete(
    '/api/v1/cycles/:id',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Remove um ciclo de estudos',
        tags: ['StudyCycles'],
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
