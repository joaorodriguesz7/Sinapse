import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { AppError } from '../domain/errors.js';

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
