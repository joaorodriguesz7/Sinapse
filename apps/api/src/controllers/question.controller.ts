import type { FastifyReply, FastifyRequest } from 'fastify';
import type { CreateQuestionLogInput } from '@sinapse/shared';
import type { QuestionService } from '../services/question.service.js';

export function createQuestionController(questionService: QuestionService) {
  return {
    async list(
      request: FastifyRequest<{ Querystring: { subjectId?: string; examBoard?: string } }>,
      reply: FastifyReply,
    ) {
      const items = await questionService.listLogs(request.authUser!.id, request.query);
      return reply.status(200).send(items);
    },

    async summary(request: FastifyRequest, reply: FastifyReply) {
      const summary = await questionService.getSummary(request.authUser!.id);
      return reply.status(200).send(summary);
    },

    async create(request: FastifyRequest<{ Body: CreateQuestionLogInput }>, reply: FastifyReply) {
      const created = await questionService.createLog(request.authUser!.id, request.body);
      return reply.status(201).send(created);
    },

    async remove(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
      await questionService.deleteLog(request.authUser!.id, request.params.id);
      return reply.status(200).send({ ok: true });
    },
  };
}
