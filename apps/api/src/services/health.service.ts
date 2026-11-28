import { env } from '../config/env.js';
import { checkDatabaseConnectivity } from '../repositories/health.repository.js';
import type { HealthResponse, MetaResponse } from '@sinapse/shared';

export async function getHealthStatus(): Promise<HealthResponse> {
  const database = await checkDatabaseConnectivity();

  return {
    status: database === 'unavailable' ? 'degraded' : 'ok',
    service: 'sinapse-api',
    version: '0.1.0',
    timestampIso: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    database,
  };
}

export function getApiMeta(): MetaResponse {
  return {
    name: 'Sinapse API',
    phase: 'Fases 1–4 — Workspace Completo de Estudos',
    environment: env.NODE_ENV,
    defaultTimezone: env.DEFAULT_TIMEZONE,
    docsPath: '/docs',
    capabilities: {
      demoDashboard: true,
      onboardingPreview: true,
      authJwtCookies: 'active',
      aiAssistantContract: 'interface-only',
    },
  };
}
