import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { createReviewController } from '../controllers/review.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  apiErrorSchema,
  completeReviewResponseSchema,
  completeReviewSchema,
  createReviewSchema,
  generateTopicReviewsSchema,
  idParamSchema,
  okResponseSchema,
  rescheduleReviewSchema,
  reviewIntervalsResponseSchema,
  reviewItemSchema,
  reviewListQuerySchema,
  reviewSummarySchema,
  updateReviewIntervalsSchema,
} from '../schemas/api.schemas.js';

export async function registerReviewRoutes(
  app: FastifyInstance,
  controller: ReturnType<typeof createReviewController>,
): Promise<void> {
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/api/v1/reviews',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Lista revisões espaçadas filtráveis por status ou disciplina',
        tags: ['Reviews'],
        querystring: reviewListQuerySchema,
        response: {
          200: z.array(reviewItemSchema),
          401: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.list(req as never, reply),
  );

  typedApp.get(
    '/api/v1/reviews/summary',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Resumo de revisões atrasadas, de hoje, próximos 7 dias e intervalos configurados',
        tags: ['Reviews'],
        response: {
          200: reviewSummarySchema,
          401: apiErrorSchema,
        },
      },
    },
    controller.summary,
  );

  typedApp.post(
    '/api/v1/reviews',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Agenda manualmente uma revisão espaçada',
        tags: ['Reviews'],
        body: createReviewSchema,
        response: {
          201: reviewItemSchema,
          400: apiErrorSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.create(req as never, reply),
  );

  typedApp.post(
    '/api/v1/reviews/generate-topic',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Gera a bateria de revisões espaçadas (24h, 7d, 15d, 30d, 60d) para um assunto',
        tags: ['Reviews'],
        body: generateTopicReviewsSchema,
        response: {
          201: z.array(reviewItemSchema),
          400: apiErrorSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.generateForTopic(req as never, reply),
  );

  typedApp.patch(
    '/api/v1/reviews/intervals',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Personaliza os intervalos padrão de revisão espaçada do usuário (em dias)',
        tags: ['Reviews'],
        body: updateReviewIntervalsSchema,
        response: {
          200: reviewIntervalsResponseSchema,
          400: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.updateIntervals(req as never, reply),
  );

  typedApp.post(
    '/api/v1/reviews/:id/complete',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Conclui revisão com grau de dificuldade (1..4); dificuldade 4 agenda reforço 24h',
        tags: ['Reviews'],
        params: idParamSchema,
        body: completeReviewSchema,
        response: {
          200: completeReviewResponseSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.complete(req as never, reply),
  );

  typedApp.post(
    '/api/v1/reviews/:id/skip',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Marca uma revisão como ignorada/pulada',
        tags: ['Reviews'],
        params: idParamSchema,
        response: {
          200: reviewItemSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.skip(req as never, reply),
  );

  typedApp.post(
    '/api/v1/reviews/:id/reschedule',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Reagenda a data de vencimento de uma revisão',
        tags: ['Reviews'],
        params: idParamSchema,
        body: rescheduleReviewSchema,
        response: {
          200: reviewItemSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.reschedule(req as never, reply),
  );

  typedApp.delete(
    '/api/v1/reviews/:id',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Exclui uma revisão espaçada',
        tags: ['Reviews'],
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
