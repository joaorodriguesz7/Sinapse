import type { FastifyReply, FastifyRequest } from 'fastify';
import { getApiMeta, getHealthStatus } from '../services/health.service.js';

export async function healthController(_request: FastifyRequest, reply: FastifyReply) {
  const health = await getHealthStatus();
  return reply.status(200).send(health);
}

export async function metaController(_request: FastifyRequest, reply: FastifyReply) {
  const meta = getApiMeta();
  return reply.status(200).send(meta);
}
