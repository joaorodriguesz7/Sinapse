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
          'API REST do Sinapse — Personal Study Workspace (Fases 1–4: Auth JWT, Disciplinas, Cronômetro, Calendário, Ciclos, Revisões, Questões, Caderno de Erros e Analytics)',
        version: '1.0.0',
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
        { name: 'Calendar', description: 'Calendário inteligente, conflitos e horas planejadas' },
        { name: 'StudyCycles', description: 'Ciclos ponderados e continuidade de estudo' },
        { name: 'Reviews', description: 'Sistema de revisões espaçadas e intervalos' },
        { name: 'Questions', description: 'Registro de questões, bancas e cálculo de pontos líquidos' },
        { name: 'Mistakes', description: 'Caderno de erros e plano de correção' },
        { name: 'Analytics', description: 'Gráficos de evolução, consistência e exportação' },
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
