import type { FastifyReply, FastifyRequest } from 'fastify';
import type { AnalyticsPeriod } from '@sinapse/shared';
import type { AnalyticsService } from '../services/analytics.service.js';

export function createAnalyticsController(analyticsService: AnalyticsService) {
  return {
    async get(
      request: FastifyRequest<{ Querystring: { period: AnalyticsPeriod } }>,
      reply: FastifyReply,
    ) {
      const data = await analyticsService.getAnalytics(
        request.authUser!.id,
        request.query.period ?? '30d',
      );
      return reply.status(200).send(data);
    },
  };
}
