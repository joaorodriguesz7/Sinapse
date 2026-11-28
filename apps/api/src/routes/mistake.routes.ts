import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { createMistakeController } from '../controllers/mistake.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  apiErrorSchema,
  createMistakeNoteSchema,
  idParamSchema,
  mistakeNoteItemSchema,
  mistakeQuerySchema,
  okResponseSchema,
  updateMistakeNoteSchema,
} from '../schemas/api.schemas.js';

export async function registerMistakeRoutes(
  app: FastifyInstance,
  controller: ReturnType<typeof createMistakeController>,
): Promise<void> {
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/api/v1/mistakes',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Lista entradas do caderno de erros do usuário',
        tags: ['Mistakes'],
        querystring: mistakeQuerySchema,
        response: {
          200: z.array(mistakeNoteItemSchema),
          401: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.list(req as never, reply),
  );

  typedApp.post(
    '/api/v1/mistakes',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Registra um erro e seu plano de correção no caderno de erros',
        tags: ['Mistakes'],
        body: createMistakeNoteSchema,
        response: {
          201: mistakeNoteItemSchema,
          400: apiErrorSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.create(req as never, reply),
  );

  typedApp.patch(
    '/api/v1/mistakes/:id',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Atualiza ou marca como resolvido um item do caderno de erros',
        tags: ['Mistakes'],
        params: idParamSchema,
        body: updateMistakeNoteSchema,
        response: {
          200: mistakeNoteItemSchema,
          400: apiErrorSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.update(req as never, reply),
  );

  typedApp.delete(
    '/api/v1/mistakes/:id',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Exclui um item do caderno de erros',
        tags: ['Mistakes'],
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
