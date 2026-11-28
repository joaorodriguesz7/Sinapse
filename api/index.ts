import type { IncomingMessage, ServerResponse } from 'node:http';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../apps/api/dist/app.js';

let cachedApp: FastifyInstance | null = null;
let readyPromise: Promise<FastifyInstance> | null = null;

async function getReadyApp(): Promise<FastifyInstance> {
  if (cachedApp) {
    return cachedApp;
  }
  if (!readyPromise) {
    readyPromise = buildApp({ logger: false }).then(async (app) => {
      await app.ready();
      cachedApp = app;
      return app;
    });
  }
  return readyPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const app = await getReadyApp();
  app.server.emit('request', req, res);
}
