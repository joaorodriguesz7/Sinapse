import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { createQuestionController } from '../controllers/question.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  apiErrorSchema,
  createQuestionLogSchema,
  idParamSchema,
  okResponseSchema,
  questionLogItemSchema,
  questionQuerySchema,
  questionSummarySchema,
} from '../schemas/api.schemas.js';

export async function registerQuestionRoutes(
  app: FastifyInstance,
  controller: ReturnType<typeof createQuestionController>,
): Promise<void> {
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/api/v1/questions',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Lista registros de resolução de questões e simulados',
        tags: ['Questions'],
        querystring: questionQuerySchema,
        response: {
          200: z.array(questionLogItemSchema),
          401: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.list(req as never, reply),
  );

  typedApp.get(
    '/api/v1/questions/summary',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Resumo de acertos, pontos líquidos, desempenho por banca e por disciplina',
        tags: ['Questions'],
        response: {
          200: questionSummarySchema,
          401: apiErrorSchema,
        },
      },
    },
    controller.summary,
  );

  typedApp.post(
    '/api/v1/questions',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Registra bloco de questões (múltipla escolha ou C/E) com penalização configurável',
        tags: ['Questions'],
        body: createQuestionLogSchema,
        response: {
          201: questionLogItemSchema,
          400: apiErrorSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.create(req as never, reply),
  );

  typedApp.delete(
    '/api/v1/questions/:id',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Remove um registro de questões',
        tags: ['Questions'],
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
