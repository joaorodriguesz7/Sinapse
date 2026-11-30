import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../domain/errors.js';

const PRISMA_CONNECTION_ERROR_CODES = new Set(['P1000', 'P1001', 'P1002', 'P1008', 'P1017']);
const PRISMA_SCHEMA_ERROR_CODES = new Set(['P2021', 'P2022']);

export function globalErrorHandler(
  error: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      statusCode: error.statusCode,
      code: error.code,
      message: error.message,
      details: error.details,
      requestId: request.id,
    });
  }

  if (error instanceof ZodError) {
    return reply.status(400).send({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Os dados enviados são inválidos.',
      details: error.flatten(),
      requestId: request.id,
    });
  }

  const fastifyErr = error as FastifyError;
  if (fastifyErr.code === 'FST_ERR_VALIDATION') {
    return reply.status(400).send({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Falha na validação dos parâmetros da requisição.',
      details: fastifyErr.validation,
      requestId: request.id,
    });
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    request.log.error({ err: error, requestId: request.id }, 'Prisma initialization error');
    return reply.status(503).send({
      statusCode: 503,
      code: 'DATABASE_UNAVAILABLE',
      message: 'Banco de dados temporariamente indisponível. Tente novamente em instantes.',
      requestId: request.id,
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    request.log.error({ err: error, prismaCode: error.code, requestId: request.id }, 'Prisma request error');

    if (PRISMA_CONNECTION_ERROR_CODES.has(error.code)) {
      return reply.status(503).send({
        statusCode: 503,
        code: 'DATABASE_UNAVAILABLE',
        message: 'Não foi possível conectar ao banco de dados. Tente novamente em instantes.',
        requestId: request.id,
      });
    }

    if (PRISMA_SCHEMA_ERROR_CODES.has(error.code)) {
      return reply.status(503).send({
        statusCode: 503,
        code: 'DATABASE_MIGRATION_PENDING',
        message: 'Estrutura do banco de dados pendente de migração.',
        requestId: request.id,
      });
    }

    if (error.code === 'P2002') {
      return reply.status(409).send({
        statusCode: 409,
        code: 'CONFLICT',
        message: 'Já existe um registro com os dados informados.',
        requestId: request.id,
      });
    }
  }

  request.log.error({ err: error, requestId: request.id }, 'Unhandled API error');

  const statusCode = fastifyErr.statusCode && fastifyErr.statusCode >= 400 ? fastifyErr.statusCode : 500;
  return reply.status(statusCode).send({
    statusCode,
    code: statusCode === 429 ? 'RATE_LIMIT_EXCEEDED' : 'INTERNAL_SERVER_ERROR',
    message:
      statusCode >= 500
        ? 'Erro interno inesperado ao processar a solicitação.'
        : error.message,
    requestId: request.id,
  });
}
