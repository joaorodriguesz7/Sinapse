import type { FastifyReply, FastifyRequest } from 'fastify';
import type { DashboardPeriod } from '@sinapse/shared';
import type { DashboardService } from '../services/dashboard.service.js';

export function createDashboardController(dashboardService: DashboardService) {
  return {
    async getLive(
      request: FastifyRequest<{ Querystring: { period: DashboardPeriod } }>,
      reply: FastifyReply,
    ) {
      const summary = await dashboardService.getLiveDashboard(
        request.authUser!.id,
        request.query.period,
      );
      return reply.status(200).send(summary);
    },
  };
}
