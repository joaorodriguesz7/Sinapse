import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { createStudySessionController } from '../controllers/study-session.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  apiErrorSchema,
  finishSessionInputSchema,
  idParamSchema,
  manualSessionInputSchema,
  okResponseSchema,
  startSessionInputSchema,
  studySessionItemSchema,
  studySessionListQuerySchema,
} from '../schemas/api.schemas.js';

export async function registerStudySessionRoutes(
  app: FastifyInstance,
  controller: ReturnType<typeof createStudySessionController>,
): Promise<void> {
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/api/v1/study-sessions/active',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Recupera sessão em andamento ou pausada para restauração após reload',
        tags: ['StudySessions'],
        response: {
          200: studySessionItemSchema.nullable(),
          401: apiErrorSchema,
        },
      },
    },
    controller.getActive,
  );

  typedApp.get(
    '/api/v1/study-sessions',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Lista histórico de sessões concluídas do usuário',
        tags: ['StudySessions'],
        querystring: studySessionListQuerySchema,
        response: {
          200: z.array(studySessionItemSchema),
          401: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.list(req as never, reply),
  );

  typedApp.post(
    '/api/v1/study-sessions/start',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Inicia cronômetro de horas líquidas (Pomodoro ou Livre)',
        tags: ['StudySessions'],
        body: startSessionInputSchema,
        response: {
          201: studySessionItemSchema,
          404: apiErrorSchema,
          409: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.start(req as never, reply),
  );

  typedApp.post(
    '/api/v1/study-sessions/:id/pause',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Pausa sessão em andamento sem contabilizar tempo pausado',
        tags: ['StudySessions'],
        params: idParamSchema,
        response: {
          200: studySessionItemSchema,
          404: apiErrorSchema,
          409: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.pause(req as never, reply),
  );

  typedApp.post(
    '/api/v1/study-sessions/:id/resume',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Retoma sessão pausada registrando o intervalo no pauseLog',
        tags: ['StudySessions'],
        params: idParamSchema,
        response: {
          200: studySessionItemSchema,
          404: apiErrorSchema,
          409: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.resume(req as never, reply),
  );

  typedApp.post(
    '/api/v1/study-sessions/:id/finish',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Finaliza sessão e persiste horas líquidas reais',
        tags: ['StudySessions'],
        params: idParamSchema,
        body: finishSessionInputSchema,
        response: {
          200: studySessionItemSchema,
          404: apiErrorSchema,
          409: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.finish(req as never, reply),
  );

  typedApp.post(
    '/api/v1/study-sessions/manual',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Registra manualmente uma sessão de estudo concluída',
        tags: ['StudySessions'],
        body: manualSessionInputSchema,
        response: {
          201: studySessionItemSchema,
          400: apiErrorSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.createManual(req as never, reply),
  );

  typedApp.delete(
    '/api/v1/study-sessions/:id',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Remove uma sessão do histórico do usuário',
        tags: ['StudySessions'],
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
