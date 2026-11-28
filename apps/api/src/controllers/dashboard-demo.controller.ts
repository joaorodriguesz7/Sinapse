import type { FastifyReply, FastifyRequest } from 'fastify';
import type { DashboardPeriod } from '@sinapse/shared';
import { getDemoDashboardSummary } from '../services/dashboard-demo.service.js';

export async function dashboardDemoController(
  request: FastifyRequest<{ Querystring: { period: DashboardPeriod } }>,
  reply: FastifyReply,
) {
  const summary = getDemoDashboardSummary(request.query.period);
  return reply.status(200).send(summary);
}
