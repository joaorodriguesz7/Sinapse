import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { createCalendarController } from '../controllers/calendar.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  apiErrorSchema,
  calendarEventItemSchema,
  calendarRangeQuerySchema,
  calendarSummarySchema,
  createCalendarEventSchema,
  idParamSchema,
  okResponseSchema,
  rescheduleOverdueBodySchema,
  rescheduleOverdueResponseSchema,
  updateCalendarEventSchema,
} from '../schemas/api.schemas.js';

export async function registerCalendarRoutes(
  app: FastifyInstance,
  controller: ReturnType<typeof createCalendarController>,
): Promise<void> {
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/api/v1/calendar/events',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Lista eventos do calendário com sinalização de conflitos de horário',
        tags: ['Calendar'],
        querystring: calendarRangeQuerySchema,
        response: {
          200: z.array(calendarEventItemSchema),
          401: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.list(req as never, reply),
  );

  typedApp.get(
    '/api/v1/calendar/summary',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Resumo de horas planejadas vs realizadas, atrasos e conflitos',
        tags: ['Calendar'],
        querystring: calendarRangeQuerySchema.pick({ from: true, to: true }),
        response: {
          200: calendarSummarySchema,
          401: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.summary(req as never, reply),
  );

  typedApp.post(
    '/api/v1/calendar/events',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Cria evento no calendário inteligente (sessão, revisão, prova ou lembrete)',
        tags: ['Calendar'],
        body: createCalendarEventSchema,
        response: {
          201: calendarEventItemSchema,
          400: apiErrorSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.create(req as never, reply),
  );

  typedApp.patch(
    '/api/v1/calendar/events/:id',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Atualiza horário (drag-and-drop/resize), conclusão ou metadados de um evento',
        tags: ['Calendar'],
        params: idParamSchema,
        body: updateCalendarEventSchema,
        response: {
          200: calendarEventItemSchema,
          400: apiErrorSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.update(req as never, reply),
  );

  typedApp.post(
    '/api/v1/calendar/reschedule-overdue',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Reagenda automaticamente atividades pendentes vencidas para o próximo bloco',
        tags: ['Calendar'],
        body: rescheduleOverdueBodySchema.optional(),
        response: {
          200: rescheduleOverdueResponseSchema,
          401: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.rescheduleOverdue(req as never, reply),
  );

  typedApp.delete(
    '/api/v1/calendar/events/:id',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Remove um evento do calendário',
        tags: ['Calendar'],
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
