import type { FastifyReply, FastifyRequest } from 'fastify';
import type { CreateMistakeNoteInput, UpdateMistakeNoteInput } from '@sinapse/shared';
import type { MistakeService } from '../services/mistake.service.js';

export function createMistakeController(mistakeService: MistakeService) {
  return {
    async list(
      request: FastifyRequest<{ Querystring: { subjectId?: string; isResolved?: boolean } }>,
      reply: FastifyReply,
    ) {
      const items = await mistakeService.listNotes(request.authUser!.id, request.query);
      return reply.status(200).send(items);
    },

    async create(request: FastifyRequest<{ Body: CreateMistakeNoteInput }>, reply: FastifyReply) {
      const created = await mistakeService.createNote(request.authUser!.id, request.body);
      return reply.status(201).send(created);
    },

    async update(
      request: FastifyRequest<{ Params: { id: string }; Body: UpdateMistakeNoteInput }>,
      reply: FastifyReply,
    ) {
      const updated = await mistakeService.updateNote(
        request.authUser!.id,
        request.params.id,
        request.body,
      );
      return reply.status(200).send(updated);
    },

    async remove(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
      await mistakeService.deleteNote(request.authUser!.id, request.params.id);
      return reply.status(200).send({ ok: true });
    },
  };
}
