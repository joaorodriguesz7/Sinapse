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
          'API REST do Sinapse — Personal Study Workspace (Fase 2: Auth JWT, Disciplinas, Cronômetro, Metas e Dashboard Real)',
        version: '0.2.0',
      },
      servers: [
        {
          url: `http://localhost:${env.PORT}`,
          description: 'Servidor local de desenvolvimento',
        },
      ],
      tags: [
        { name: 'System', description: 'Saúde do serviço e metadados da plataforma' },
        { name: 'Auth', description: 'Cadastro, login, rotação de refresh tokens e sessão' },
        { name: 'Dashboard', description: 'Indicadores reais e modo demonstração' },
        { name: 'Onboarding', description: 'Prévia e persistência inicial do plano de estudos' },
        { name: 'Subjects', description: 'Disciplinas, assuntos hierárquicos e importação CSV' },
        { name: 'StudySessions', description: 'Cronômetro de horas líquidas, pausas e histórico' },
        { name: 'Goals', description: 'Metas de estudo e cálculo dinâmico de progresso' },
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
