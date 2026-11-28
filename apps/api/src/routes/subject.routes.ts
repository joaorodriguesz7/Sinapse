import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { createSubjectController } from '../controllers/subject.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  apiErrorSchema,
  createSubjectInputSchema,
  createTopicInputSchema,
  csvImportInputSchema,
  csvImportResultSchema,
  idParamSchema,
  okResponseSchema,
  subjectIdParamSchema,
  subjectSummarySchema,
  topicIdParamSchema,
  topicItemSchema,
  updateSubjectInputSchema,
  updateTopicInputSchema,
} from '../schemas/api.schemas.js';

export async function registerSubjectRoutes(
  app: FastifyInstance,
  controller: ReturnType<typeof createSubjectController>,
): Promise<void> {
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/api/v1/subjects',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Lista disciplinas, assuntos hierárquicos e métricas acumuladas do usuário',
        tags: ['Subjects'],
        response: {
          200: z.array(subjectSummarySchema),
          401: apiErrorSchema,
        },
      },
    },
    controller.list,
  );

  typedApp.post(
    '/api/v1/subjects',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Cria uma nova disciplina',
        tags: ['Subjects'],
        body: createSubjectInputSchema,
        response: {
          201: subjectSummarySchema,
          400: apiErrorSchema,
          409: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.create(req as never, reply),
  );

  typedApp.patch(
    '/api/v1/subjects/:id',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Atualiza atributos de uma disciplina do usuário',
        tags: ['Subjects'],
        params: idParamSchema,
        body: updateSubjectInputSchema,
        response: {
          200: subjectSummarySchema,
          404: apiErrorSchema,
          409: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.update(req as never, reply),
  );

  typedApp.delete(
    '/api/v1/subjects/:id',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Remove uma disciplina do usuário',
        tags: ['Subjects'],
        params: idParamSchema,
        response: {
          200: okResponseSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.remove(req as never, reply),
  );

  typedApp.post(
    '/api/v1/subjects/import-csv',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Importa disciplinas e assuntos hierárquicos via CSV',
        tags: ['Subjects'],
        body: csvImportInputSchema,
        response: {
          200: csvImportResultSchema,
          400: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.importCsv(req as never, reply),
  );

  typedApp.post(
    '/api/v1/subjects/:subjectId/topics',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Adiciona um assunto ou subassunto em uma disciplina',
        tags: ['Subjects'],
        params: subjectIdParamSchema,
        body: createTopicInputSchema,
        response: {
          201: topicItemSchema,
          400: apiErrorSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.createTopic(req as never, reply),
  );

  typedApp.patch(
    '/api/v1/topics/:topicId',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Atualiza título, ordem ou conclusão de um assunto',
        tags: ['Subjects'],
        params: topicIdParamSchema,
        body: updateTopicInputSchema,
        response: {
          200: topicItemSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.updateTopic(req as never, reply),
  );

  typedApp.delete(
    '/api/v1/topics/:topicId',
    {
      preHandler: [requireAuth],
      schema: {
        summary: 'Exclui um assunto do edital',
        tags: ['Subjects'],
        params: topicIdParamSchema,
        response: {
          200: okResponseSchema,
          404: apiErrorSchema,
        },
      },
    },
    (req, reply) => controller.removeTopic(req as never, reply),
  );
}
