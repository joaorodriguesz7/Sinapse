import type { FastifyReply, FastifyRequest } from 'fastify';
import type { CreateGoalInput, UpdateGoalInput } from '@sinapse/shared';
import type { GoalService } from '../services/goal.service.js';

export function createGoalController(goalService: GoalService) {
  return {
    async list(request: FastifyRequest, reply: FastifyReply) {
      const items = await goalService.listGoals(request.authUser!.id);
      return reply.status(200).send(items);
    },

    async create(request: FastifyRequest<{ Body: CreateGoalInput }>, reply: FastifyReply) {
      const created = await goalService.createGoal(request.authUser!.id, request.body);
      return reply.status(201).send(created);
    },

    async update(
      request: FastifyRequest<{ Params: { id: string }; Body: UpdateGoalInput }>,
      reply: FastifyReply,
    ) {
      const updated = await goalService.updateGoal(
        request.authUser!.id,
        request.params.id,
        request.body,
      );
      return reply.status(200).send(updated);
    },

    async remove(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
      await goalService.deleteGoal(request.authUser!.id, request.params.id);
      return reply.status(200).send({ ok: true });
    },
  };
}
