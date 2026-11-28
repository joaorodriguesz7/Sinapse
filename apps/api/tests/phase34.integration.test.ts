import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { createInMemoryRepositories } from '../src/repositories/memory/in-memory.repositories.js';

function extractCookieHeader(
  cookies: Array<{ name: string; value: string }>,
  names?: string[],
): string {
  return cookies
    .filter((c) => !names || names.includes(c.name))
    .map((c) => `${c.name}=${c.value}`)
    .join('; ');
}

describe('Sinapse API — Fases 3 e 4 (Calendário, Ciclos, Revisões, Questões, Erros e Analytics)', () => {
  let app: FastifyInstance;
  let cookieHeader = '';
  let subjectConstId = '';
  let subjectPortId = '';
  let topicId = '';

  beforeAll(async () => {
    app = await buildApp({
      logger: false,
      repositories: createInMemoryRepositories(),
    });
    await app.ready();

    const reg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Clara Mendes',
        email: 'clara@sinapse.dev',
        password: 'Password123!',
      },
    });
    expect(reg.statusCode).toBe(201);
    cookieHeader = extractCookieHeader(reg.cookies, ['sinapse_access']);

    const s1 = await app.inject({
      method: 'POST',
      url: '/api/v1/subjects',
      headers: { cookie: cookieHeader },
      payload: {
        name: 'Direito Constitucional',
        color: '#B8A6FF',
        icon: 'scale',
        priority: 5,
        weight: 2,
      },
    });
    subjectConstId = s1.json().id;

    const s2 = await app.inject({
      method: 'POST',
      url: '/api/v1/subjects',
      headers: { cookie: cookieHeader },
      payload: {
        name: 'Português',
        color: '#86EFAC',
        icon: 'book',
        priority: 4,
        weight: 1.5,
      },
    });
    subjectPortId = s2.json().id;

    const top = await app.inject({
      method: 'POST',
      url: `/api/v1/subjects/${subjectConstId}/topics`,
      headers: { cookie: cookieHeader },
      payload: { title: 'Controle de Constitucionalidade' },
    });
    expect(top.statusCode).toBe(201);
    topicId = top.json().id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('calendário detecta conflitos de horário, calcula aderência e reagenda eventos vencidos', async () => {
    const yesterdayStart = new Date(Date.now() - 25 * 3600 * 1000).toISOString();
    const yesterdayEnd = new Date(Date.now() - 23 * 3600 * 1000).toISOString();
    const overlapStart = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const overlapEnd = new Date(Date.now() - 22 * 3600 * 1000).toISOString();

    const ev1 = await app.inject({
      method: 'POST',
      url: '/api/v1/calendar/events',
      headers: { cookie: cookieHeader },
      payload: {
        subjectId: subjectConstId,
        title: 'Teoria Controle Concentrado',
        eventType: 'STUDY_SESSION',
        startsAt: yesterdayStart,
        endsAt: yesterdayEnd,
      },
    });
    expect(ev1.statusCode).toBe(201);

    const ev2 = await app.inject({
      method: 'POST',
      url: '/api/v1/calendar/events',
      headers: { cookie: cookieHeader },
      payload: {
        subjectId: subjectPortId,
        title: 'Bateria Sintaxe',
        eventType: 'STUDY_SESSION',
        startsAt: overlapStart,
        endsAt: overlapEnd,
      },
    });
    expect(ev2.statusCode).toBe(201);

    const listRes = await app.inject({
      method: 'GET',
      url: '/api/v1/calendar/events',
      headers: { cookie: cookieHeader },
    });
    expect(listRes.statusCode).toBe(200);
    const events = listRes.json();
    expect(events).toHaveLength(2);
    expect(events.every((e: { hasConflict?: boolean }) => e.hasConflict)).toBe(true);

    const summaryRes = await app.inject({
      method: 'GET',
      url: '/api/v1/calendar/summary',
      headers: { cookie: cookieHeader },
    });
    expect(summaryRes.statusCode).toBe(200);
    expect(summaryRes.json().conflicts).toHaveLength(1);
    expect(summaryRes.json().overdueCount).toBe(2);

    const rescheduleRes = await app.inject({
      method: 'POST',
      url: '/api/v1/calendar/reschedule-overdue',
      headers: { cookie: cookieHeader },
      payload: {},
    });
    expect(rescheduleRes.statusCode).toBe(200);
    expect(rescheduleRes.json().rescheduledCount).toBe(2);
  });

  it('ciclo de estudos distribui minutos por peso e mantém ponto de retomada', async () => {
    const createCycle = await app.inject({
      method: 'POST',
      url: '/api/v1/cycles',
      headers: { cookie: cookieHeader },
      payload: {
        name: 'Ciclo Reta Final',
        weeklyHoursTarget: 20,
        autoDistribute: true,
        items: [
          { subjectId: subjectConstId, weight: 2, priority: 5 },
          { subjectId: subjectPortId, weight: 1, priority: 3 },
        ],
      },
    });
    expect(createCycle.statusCode).toBe(201);
    const cycle = createCycle.json();
    expect(cycle.currentItemIndex).toBe(0);
    expect(cycle.items[0].plannedMinutes).toBeGreaterThan(cycle.items[1].plannedMinutes);

    const advRes = await app.inject({
      method: 'POST',
      url: `/api/v1/cycles/${cycle.id}/advance`,
      headers: { cookie: cookieHeader },
      payload: {},
    });
    expect(advRes.statusCode).toBe(200);
    expect(advRes.json().currentItemIndex).toBe(1);
    expect(advRes.json().items[0].completedCycles).toBe(1);
  });

  it('gera revisões espaçadas ao concluir assunto e reforço de 24h quando dificuldade é 4', async () => {
    const patchTopic = await app.inject({
      method: 'PATCH',
      url: `/api/v1/topics/${topicId}`,
      headers: { cookie: cookieHeader },
      payload: { isCompleted: true },
    });
    expect(patchTopic.statusCode).toBe(200);

    const reviewsRes = await app.inject({
      method: 'GET',
      url: '/api/v1/reviews',
      headers: { cookie: cookieHeader },
    });
    expect(reviewsRes.statusCode).toBe(200);
    const list = reviewsRes.json();
    expect(list.map((r: { intervalDays: number }) => r.intervalDays)).toEqual([1, 7, 15, 30, 60]);

    const completeHard = await app.inject({
      method: 'POST',
      url: `/api/v1/reviews/${list[0].id}/complete`,
      headers: { cookie: cookieHeader },
      payload: { difficulty: 4, notes: 'Errei exceção da ADC.' },
    });
    expect(completeHard.statusCode).toBe(200);
    expect(completeHard.json().completed.status).toBe('COMPLETED');
    expect(completeHard.json().reinforcement).not.toBeNull();
    expect(completeHard.json().reinforcement.intervalDays).toBe(1);
  });

  it('registra questões Cebraspe com penalização, caderno de erros e alimenta analytics', async () => {
    const manualSession = await app.inject({
      method: 'POST',
      url: '/api/v1/study-sessions/manual',
      headers: { cookie: cookieHeader },
      payload: {
        subjectId: subjectConstId,
        topicId,
        studyType: 'QUESTIONS',
        startedAtIso: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        endedAtIso: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
        pausedMinutes: 10,
        notes: 'Bateria focada',
      },
    });
    expect(manualSession.statusCode).toBe(201);

    const qRes = await app.inject({
      method: 'POST',
      url: '/api/v1/questions',
      headers: { cookie: cookieHeader },
      payload: {
        subjectId: subjectConstId,
        topicId,
        examBoard: 'CEBRASPE',
        format: 'TRUE_FALSE',
        totalQuestions: 40,
        correctCount: 30,
        wrongCount: 6,
        blankCount: 4,
        penaltyPerWrong: 1,
        durationMinutes: 45,
      },
    });
    expect(qRes.statusCode).toBe(201);
    expect(qRes.json().netScore).toBe(24);
    expect(qRes.json().accuracyPct).toBe(75);

    const mistakeRes = await app.inject({
      method: 'POST',
      url: '/api/v1/mistakes',
      headers: { cookie: cookieHeader },
      payload: {
        subjectId: subjectConstId,
        topicId,
        questionLogId: qRes.json().id,
        title: 'Legitimados ativos da ADI',
        errorReason: 'Confundi governadores com conselho seccional da OAB',
        correction: 'Art. 103 CF: Conselho Federal da OAB é legitimado universal; seccional não.',
      },
    });
    expect(mistakeRes.statusCode).toBe(201);

    const resolveRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/mistakes/${mistakeRes.json().id}`,
      headers: { cookie: cookieHeader },
      payload: { isResolved: true },
    });
    expect(resolveRes.statusCode).toBe(200);
    expect(resolveRes.json().isResolved).toBe(true);

    const goalRes = await app.inject({
      method: 'POST',
      url: '/api/v1/goals',
      headers: { cookie: cookieHeader },
      payload: {
        title: 'Meta rápida para analytics',
        periodType: 'DAILY',
        metricType: 'NET_HOURS',
        targetValue: 0.5,
      },
    });
    expect(goalRes.statusCode).toBe(201);

    const completeGoalRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/goals/${goalRes.json().id}`,
      headers: { cookie: cookieHeader },
      payload: { isCompleted: true },
    });
    expect(completeGoalRes.statusCode).toBe(200);

    const shortSessionStart = await app.inject({
      method: 'POST',
      url: '/api/v1/study-sessions/start',
      headers: { cookie: cookieHeader },
      payload: {
        subjectId: subjectConstId,
        topicId,
        studyType: 'THEORY',
        mode: 'POMODORO',
      },
    });
    expect(shortSessionStart.statusCode).toBe(201);

    const shortSessionFinish = await app.inject({
      method: 'POST',
      url: `/api/v1/study-sessions/${shortSessionStart.json().id}/finish`,
      headers: { cookie: cookieHeader },
      payload: { notes: 'Sessão curta para paridade de sequência' },
    });
    expect(shortSessionFinish.statusCode).toBe(200);

    const [dashboardRes, analyticsRes] = await Promise.all([
      app.inject({
        method: 'GET',
        url: '/api/v1/dashboard?period=7d',
        headers: { cookie: cookieHeader },
      }),
      app.inject({
        method: 'GET',
        url: '/api/v1/analytics?period=30d',
        headers: { cookie: cookieHeader },
      }),
    ]);
    expect(dashboardRes.statusCode).toBe(200);
    expect(analyticsRes.statusCode).toBe(200);
    const dashboard = dashboardRes.json();
    const analytics = analyticsRes.json();
    expect(analytics.hoursEvolution.length).toBeGreaterThan(0);
    expect(analytics.consistencyHeatmap).toHaveLength(84);
    expect(analytics.productivityIndicators.resolvedMistakesRatePct).toBe(100);
    expect(analytics.productivityIndicators.currentStreakDays).toBeGreaterThanOrEqual(1);
    expect(analytics.productivityIndicators.currentStreakDays).toBe(dashboard.kpis.streakDays);
    expect(analytics.studyTypeDistribution).toHaveLength(4);
    expect(analytics.completedGoalsHistory.some((g: { targetLabel: string }) => g.targetLabel.includes('h líquidas'))).toBe(true);
  });
});
