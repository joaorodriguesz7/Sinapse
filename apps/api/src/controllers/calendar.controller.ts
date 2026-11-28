import type { FastifyReply, FastifyRequest } from 'fastify';
import type {
  CalendarEventType,
  CreateCalendarEventInput,
  UpdateCalendarEventInput,
} from '@sinapse/shared';
import type { CalendarService } from '../services/calendar.service.js';

export function createCalendarController(calendarService: CalendarService) {
  return {
    async list(
      request: FastifyRequest<{
        Querystring: { from?: string; to?: string; eventType?: CalendarEventType };
      }>,
      reply: FastifyReply,
    ) {
      const items = await calendarService.listEvents(request.authUser!.id, request.query);
      return reply.status(200).send(items);
    },

    async summary(
      request: FastifyRequest<{ Querystring: { from?: string; to?: string } }>,
      reply: FastifyReply,
    ) {
      const summary = await calendarService.getSummary(request.authUser!.id, request.query);
      return reply.status(200).send(summary);
    },

    async create(
      request: FastifyRequest<{ Body: CreateCalendarEventInput }>,
      reply: FastifyReply,
    ) {
      const created = await calendarService.createEvent(request.authUser!.id, request.body);
      return reply.status(201).send(created);
    },

    async update(
      request: FastifyRequest<{ Params: { id: string }; Body: UpdateCalendarEventInput }>,
      reply: FastifyReply,
    ) {
      const updated = await calendarService.updateEvent(
        request.authUser!.id,
        request.params.id,
        request.body,
      );
      return reply.status(200).send(updated);
    },

    async rescheduleOverdue(
      request: FastifyRequest<{ Body: { targetStartIso?: string } }>,
      reply: FastifyReply,
    ) {
      const result = await calendarService.rescheduleOverdue(
        request.authUser!.id,
        request.body?.targetStartIso,
      );
      return reply.status(200).send(result);
    },

    async remove(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
      await calendarService.deleteEvent(request.authUser!.id, request.params.id);
      return reply.status(200).send({ ok: true });
    },
  };
}
