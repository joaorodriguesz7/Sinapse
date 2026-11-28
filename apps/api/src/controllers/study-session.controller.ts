import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ManualSessionInput, StartSessionInput, StudyType } from '@sinapse/shared';
import type { StudySessionService } from '../services/study-session.service.js';

export function createStudySessionController(sessionService: StudySessionService) {
  return {
    async getActive(request: FastifyRequest, reply: FastifyReply) {
      const active = await sessionService.getActiveSession(request.authUser!.id);
      return reply.status(200).send(active);
    },

    async list(
      request: FastifyRequest<{
        Querystring: { subjectId?: string; studyType?: StudyType; limit: number };
      }>,
      reply: FastifyReply,
    ) {
      const items = await sessionService.listSessions(request.authUser!.id, request.query);
      return reply.status(200).send(items);
    },

    async start(request: FastifyRequest<{ Body: StartSessionInput }>, reply: FastifyReply) {
      const created = await sessionService.startSession(request.authUser!.id, request.body);
      return reply.status(201).send(created);
    },

    async pause(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
      const updated = await sessionService.pauseSession(request.authUser!.id, request.params.id);
      return reply.status(200).send(updated);
    },

    async resume(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
      const updated = await sessionService.resumeSession(request.authUser!.id, request.params.id);
      return reply.status(200).send(updated);
    },

    async finish(
      request: FastifyRequest<{ Params: { id: string }; Body: { notes?: string } }>,
      reply: FastifyReply,
    ) {
      const updated = await sessionService.finishSession(
        request.authUser!.id,
        request.params.id,
        request.body?.notes,
      );
      return reply.status(200).send(updated);
    },

    async createManual(request: FastifyRequest<{ Body: ManualSessionInput }>, reply: FastifyReply) {
      const created = await sessionService.createManualSession(request.authUser!.id, request.body);
      return reply.status(201).send(created);
    },

    async remove(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
      await sessionService.deleteSession(request.authUser!.id, request.params.id);
      return reply.status(200).send({ ok: true });
    },
  };
}
