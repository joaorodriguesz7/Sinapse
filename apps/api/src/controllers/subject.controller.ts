import type { FastifyReply, FastifyRequest } from 'fastify';
import type {
  CreateSubjectInput,
  CreateTopicInput,
  UpdateSubjectInput,
  UpdateTopicInput,
} from '@sinapse/shared';
import type { SubjectService } from '../services/subject.service.js';

export function createSubjectController(subjectService: SubjectService) {
  return {
    async list(request: FastifyRequest, reply: FastifyReply) {
      const items = await subjectService.listSubjects(request.authUser!.id);
      return reply.status(200).send(items);
    },

    async create(request: FastifyRequest<{ Body: CreateSubjectInput }>, reply: FastifyReply) {
      const created = await subjectService.createSubject(request.authUser!.id, request.body);
      return reply.status(201).send(created);
    },

    async update(
      request: FastifyRequest<{ Params: { id: string }; Body: UpdateSubjectInput }>,
      reply: FastifyReply,
    ) {
      const updated = await subjectService.updateSubject(
        request.authUser!.id,
        request.params.id,
        request.body,
      );
      return reply.status(200).send(updated);
    },

    async remove(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
      await subjectService.deleteSubject(request.authUser!.id, request.params.id);
      return reply.status(200).send({ ok: true });
    },

    async importCsv(
      request: FastifyRequest<{ Body: { csvText: string } }>,
      reply: FastifyReply,
    ) {
      const result = await subjectService.importCsv(request.authUser!.id, request.body.csvText);
      return reply.status(200).send(result);
    },

    async createTopic(
      request: FastifyRequest<{ Params: { subjectId: string }; Body: CreateTopicInput }>,
      reply: FastifyReply,
    ) {
      const topic = await subjectService.createTopic(
        request.authUser!.id,
        request.params.subjectId,
        request.body,
      );
      return reply.status(201).send(topic);
    },

    async updateTopic(
      request: FastifyRequest<{ Params: { topicId: string }; Body: UpdateTopicInput }>,
      reply: FastifyReply,
    ) {
      const topic = await subjectService.updateTopic(
        request.authUser!.id,
        request.params.topicId,
        request.body,
      );
      return reply.status(200).send(topic);
    },

    async removeTopic(
      request: FastifyRequest<{ Params: { topicId: string } }>,
      reply: FastifyReply,
    ) {
      await subjectService.deleteTopic(request.authUser!.id, request.params.topicId);
      return reply.status(200).send({ ok: true });
    },
  };
}
