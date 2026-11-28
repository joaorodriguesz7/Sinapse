import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';

describe('Sinapse API — Fase 1 (Integration)', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp({ logger: false });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health responde com contrato válido e sem exigir banco conectado', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/health',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.service).toBe('sinapse-api');
    expect(['ok', 'degraded']).toContain(body.status);
    expect(['connected', 'unconfigured', 'unavailable']).toContain(body.database);
  });

  it('GET /api/v1/meta expõe metadados da Fase 1', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/meta',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.name).toBe('Sinapse API');
    expect(body.defaultTimezone).toBe('America/Sao_Paulo');
    expect(body.capabilities.demoDashboard).toBe(true);
    expect(body.capabilities.aiAssistantContract).toBe('interface-only');
  });

  it('GET /api/v1/dashboard/demo?period=7d retorna indicadores marcados explicitamente como demo', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/dashboard/demo?period=7d',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.isDemo).toBe(true);
    expect(body.dataSource).toBe('api-demo');
    expect(body.period).toBe('7d');
    expect(body.trendSeries.length).toBeGreaterThan(0);
    expect(body.bestSubject.accuracyPercent).toBeGreaterThanOrEqual(
      body.worstSubject.accuracyPercent,
    );
  });

  it('GET /api/v1/dashboard/demo?period=invalid retorna erro 400 padronizado', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/dashboard/demo?period=invalid',
    });

    expect(response.statusCode).toBe(400);
    const body = response.json();
    expect(body.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/v1/onboarding/preview calcula distribuição ponderada por disciplina e contagem regressiva', async () => {
    const futureExam = new Date(Date.now() + 45 * 86_400_000).toISOString();

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/onboarding/preview',
      payload: {
        studentName: 'Ana Clara',
        objective: 'PUBLIC_EXAM',
        goals: {
          dailyHoursTarget: 3,
          weeklyHoursTarget: 18,
          availableWeekdays: [1, 2, 3, 4, 5, 6],
        },
        subjects: [
          {
            id: 's1',
            name: 'Direito Constitucional',
            color: '#B8A6FF',
            icon: 'scale',
            priority: 5,
            weight: 2,
          },
          {
            id: 's2',
            name: 'Português',
            color: '#86EFAC',
            icon: 'book',
            priority: 3,
            weight: 1,
          },
        ],
        exam: {
          hasExamDate: true,
          examTitle: 'TRT 2ª Região',
          institution: 'FCC',
          examDateIso: futureExam,
        },
        routine: {
          preferredPeriod: 'MORNING',
          timerMode: 'POMODORO',
          pomodoroFocusMinutes: 50,
          pomodoroBreakMinutes: 10,
          reviewIntervalsDays: [1, 7, 15, 30, 60],
          timezone: 'America/Sao_Paulo',
          theme: 'DARK',
          glassQuality: 'HIGH',
        },
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.recommendedWeeklyHours).toBe(18);
    expect(body.daysUntilExam).toBeGreaterThanOrEqual(44);
    expect(body.subjectAllocations).toHaveLength(2);
    expect(body.subjectAllocations[0].weeklyMinutes).toBeGreaterThan(
      body.subjectAllocations[1].weeklyMinutes,
    );
  });

  it('POST /api/v1/onboarding/preview rejeita payload inválido com 400', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/onboarding/preview',
      payload: {
        objective: 'INVALID_OBJECTIVE',
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('GET /docs/json expõe especificação OpenAPI gerada automaticamente', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/docs/json',
    });

    expect(response.statusCode).toBe(200);
    const spec = response.json();
    expect(spec.openapi).toBeDefined();
    expect(spec.info.title).toBe('Sinapse API');
    expect(spec.paths['/api/v1/dashboard/demo']).toBeDefined();
  });
});
