import type { FastifyReply, FastifyRequest } from 'fastify';
import type {
  AdvanceStudyCycleInput,
  CreateStudyCycleInput,
  UpdateStudyCycleInput,
} from '@sinapse/shared';
import type { StudyCycleService } from '../services/study-cycle.service.js';

export function createStudyCycleController(cycleService: StudyCycleService) {
  return {
    async list(request: FastifyRequest, reply: FastifyReply) {
      const cycles = await cycleService.listCycles(request.authUser!.id);
      return reply.status(200).send(cycles);
    },

    async create(request: FastifyRequest<{ Body: CreateStudyCycleInput }>, reply: FastifyReply) {
      const created = await cycleService.createCycle(request.authUser!.id, request.body);
      return reply.status(201).send(created);
    },

    async update(
      request: FastifyRequest<{ Params: { id: string }; Body: UpdateStudyCycleInput }>,
      reply: FastifyReply,
    ) {
      const updated = await cycleService.updateCycle(
        request.authUser!.id,
        request.params.id,
        request.body,
      );
      return reply.status(200).send(updated);
    },

    async advance(
      request: FastifyRequest<{ Params: { id: string }; Body: AdvanceStudyCycleInput }>,
      reply: FastifyReply,
    ) {
      const updated = await cycleService.advanceCycle(
        request.authUser!.id,
        request.params.id,
        request.body?.targetIndex,
      );
      return reply.status(200).send(updated);
    },

    async remove(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
      await cycleService.deleteCycle(request.authUser!.id, request.params.id);
      return reply.status(200).send({ ok: true });
    },
  };
}
