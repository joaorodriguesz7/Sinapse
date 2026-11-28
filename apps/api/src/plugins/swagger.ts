import fastifySwagger from '@fastify/swagger';
import fastifySwaggerUi from '@fastify/swagger-ui';
import type { FastifyInstance } from 'fastify';
import { jsonSchemaTransform } from 'fastify-type-provider-zod';
import { env } from '../config/env.js';

export async function registerSwagger(app: FastifyInstance): Promise<void> {
  await app.register(fastifySwagger, {
    openapi: {
      info: {
        title: 'Sinapse API',
        description:
          'API REST do Sinapse — Personal Study Workspace (Fase 1: Fundação, Contratos & Demo Engine)',
        version: '0.1.0',
      },
      servers: [
        {
          url: `http://localhost:${env.PORT}`,
          description: 'Servidor local de desenvolvimento',
        },
      ],
      tags: [
        { name: 'System', description: 'Saúde do serviço e metadados da plataforma' },
        { name: 'Dashboard', description: 'Indicadores e séries temporais (Modo Demonstração na Fase 1)' },
        { name: 'Onboarding', description: 'Validação e prévia personalizada do plano inicial' },
      ],
    },
    transform: jsonSchemaTransform,
  });

  await app.register(fastifySwaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true,
    },
  });
}
