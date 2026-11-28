import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { parseSubjectsCsv } from '@sinapse/shared';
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

describe('Sinapse API — Fase 2 (Auth, Disciplinas, Sessões, Metas e Dashboard Real)', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp({
      logger: false,
      repositories: createInMemoryRepositories(),
    });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('parseSubjectsCsv suporta delimitador ; e hierarquia assunto/subassunto', () => {
    const parsed = parseSubjectsCsv(`
disciplina;assunto;subassunto;cor;peso;prioridade
Direito Constitucional;Direitos Fundamentais;Remédios Constitucionais;#B8A6FF;2;5
Direito Constitucional;Direitos Fundamentais;Nacionalidade;#B8A6FF;2;5
Português;Sintaxe;;#86EFAC;1.5;4
    `);

    expect(parsed.groups).toHaveLength(2);
    expect(parsed.groups[0]!.name).toBe('Direito Constitucional');
    expect(parsed.groups[0]!.topics[0]!.subTopics).toEqual([
      'Remédios Constitucionais',
      'Nacionalidade',
    ]);
  });

  it('executa fluxo completo de cadastro, login, /auth/me, rotação de refresh token e detecção de reuso', async () => {
    const reg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Lucas Silva',
        email: 'lucas@sinapse.dev',
        password: 'Password123!',
      },
    });
    expect(reg.statusCode).toBe(201);
    const regBody = reg.json();
    expect(regBody.user.email).toBe('lucas@sinapse.dev');

    // E-mail duplicado -> 409
    const dup = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Outro Lucas',
        email: 'LUCAS@sinapse.dev',
        password: 'Password123!',
      },
    });
    expect(dup.statusCode).toBe(409);

    // Login
    const login = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'lucas@sinapse.dev',
        password: 'Password123!',
      },
    });
    expect(login.statusCode).toBe(200);
    const initialCookies = login.cookies;
    const accessHeader = extractCookieHeader(initialCookies, ['sinapse_access']);
    const oldRefreshHeader = extractCookieHeader(initialCookies, ['sinapse_refresh']);

    // /auth/me sem cookie -> 401
    const unauthMe = await app.inject({ method: 'GET', url: '/api/v1/auth/me' });
    expect(unauthMe.statusCode).toBe(401);

    // /auth/me autenticado -> 200
    const me = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { cookie: accessHeader },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json().user.name).toBe('Lucas Silva');

    // Refresh Token Rotation
    const refreshed = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      headers: { cookie: oldRefreshHeader },
    });
    expect(refreshed.statusCode).toBe(200);
    const newRefreshHeader = extractCookieHeader(refreshed.cookies, ['sinapse_refresh']);
    expect(newRefreshHeader).not.toBe(oldRefreshHeader);

    // Reutilizar o refresh antigo deve detectar reuso e revogar toda a família!
    const reuse = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      headers: { cookie: oldRefreshHeader },
    });
    expect(reuse.statusCode).toBe(401);
    expect(reuse.json().code).toBe('TOKEN_REUSE_DETECTED');

    // Mesmo o novo refresh emitido na mesma família agora está revogado!
    const afterRevoke = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      headers: { cookie: newRefreshHeader },
    });
    expect(afterRevoke.statusCode).toBe(401);
  });

  it('isola dados por usuário e executa disciplinas, CSV, sessões líquidas, metas e dashboard real', async () => {
    const regA = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Usuário A',
        email: 'usera@sinapse.dev',
        password: 'Password123!',
      },
    });
    const cookieA = extractCookieHeader(regA.cookies, ['sinapse_access']);

    const regB = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Usuário B',
        email: 'userb@sinapse.dev',
        password: 'Password123!',
      },
    });
    const cookieB = extractCookieHeader(regB.cookies, ['sinapse_access']);

    // Onboarding autenticado
    const onboardingRes = await app.inject({
      method: 'POST',
      url: '/api/v1/onboarding/complete',
      headers: { cookie: cookieA },
      payload: {
        studentName: 'Usuário A',
        objective: 'PUBLIC_EXAM',
        goals: {
          dailyHoursTarget: 3,
          weeklyHoursTarget: 18,
          availableWeekdays: [1, 2, 3, 4, 5, 6],
        },
        subjects: [
          {
            id: 'tmp-1',
            name: 'Direito Administrativo',
            color: '#7DD3FC',
            icon: 'scale',
            priority: 4,
            weight: 2,
          },
        ],
        exam: {
          hasExamDate: true,
          examTitle: 'TRF 1ª Região',
          institution: 'FGV',
          examDateIso: new Date(Date.now() + 60 * 86_400_000).toISOString(),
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
    expect(onboardingRes.statusCode).toBe(200);

    // Importação CSV para Usuário A
    const csvRes = await app.inject({
      method: 'POST',
      url: '/api/v1/subjects/import-csv',
      headers: { cookie: cookieA },
      payload: {
        csvText: `disciplina,assunto,subassunto,cor,peso,prioridade
Direito Administrativo,Licitações,Lei 14.133/21,#7DD3FC,2,5
Língua Portuguesa,Interpretação,,#86EFAC,1.5,4`,
      },
    });
    expect(csvRes.statusCode).toBe(200);
    expect(csvRes.json().subjectsCreated).toBe(1);
    expect(csvRes.json().subjectsReused).toBe(1);
    expect(csvRes.json().topicsCreated).toBe(3);

    const listSubjectsA = await app.inject({
      method: 'GET',
      url: '/api/v1/subjects',
      headers: { cookie: cookieA },
    });
    expect(listSubjectsA.statusCode).toBe(200);
    const subjA = listSubjectsA.json()[0];
    expect(subjA.topics.length).toBeGreaterThan(0);

    // Usuário B não consegue alterar disciplina do Usuário A (404)
    const crossUpdate = await app.inject({
      method: 'PATCH',
      url: `/api/v1/subjects/${subjA.id}`,
      headers: { cookie: cookieB },
      payload: { name: 'Hack' },
    });
    expect(crossUpdate.statusCode).toBe(404);

    // Iniciar -> Pausar -> Retomar -> Finalizar sessão
    const started = await app.inject({
      method: 'POST',
      url: '/api/v1/study-sessions/start',
      headers: { cookie: cookieA },
      payload: {
        subjectId: subjA.id,
        topicId: subjA.topics[0].id,
        studyType: 'THEORY',
        mode: 'POMODORO',
      },
    });
    expect(started.statusCode).toBe(201);
    const sessionId = started.json().id;

    // Bloqueia segunda sessão simultânea
    const conflict = await app.inject({
      method: 'POST',
      url: '/api/v1/study-sessions/start',
      headers: { cookie: cookieA },
      payload: { subjectId: subjA.id, studyType: 'THEORY', mode: 'STOPWATCH' },
    });
    expect(conflict.statusCode).toBe(409);

    const paused = await app.inject({
      method: 'POST',
      url: `/api/v1/study-sessions/${sessionId}/pause`,
      headers: { cookie: cookieA },
    });
    expect(paused.statusCode).toBe(200);
    expect(paused.json().status).toBe('PAUSED');

    const resumed = await app.inject({
      method: 'POST',
      url: `/api/v1/study-sessions/${sessionId}/resume`,
      headers: { cookie: cookieA },
    });
    expect(resumed.statusCode).toBe(200);
    expect(resumed.json().status).toBe('RUNNING');

    const finished = await app.inject({
      method: 'POST',
      url: `/api/v1/study-sessions/${sessionId}/finish`,
      headers: { cookie: cookieA },
      payload: { notes: 'Estudo concluído' },
    });
    expect(finished.statusCode).toBe(200);
    expect(finished.json().status).toBe('COMPLETED');

    // Sessão manual de 2h (30m de pausa = 1h30 líquidas = 5400s)
    const now = Date.now();
    const manual = await app.inject({
      method: 'POST',
      url: '/api/v1/study-sessions/manual',
      headers: { cookie: cookieA },
      payload: {
        subjectId: subjA.id,
        studyType: 'QUESTIONS',
        startedAtIso: new Date(now - 2 * 3_600_000).toISOString(),
        endedAtIso: new Date(now).toISOString(),
        pausedMinutes: 30,
        notes: 'Bateria FGV',
      },
    });
    expect(manual.statusCode).toBe(201);
    expect(manual.json().netDurationSeconds).toBe(5400);

    // Metas: verifica cálculo dinâmico de progresso após sessão manual (1.5h / 3h = 50%)
    const goalsRes = await app.inject({
      method: 'GET',
      url: '/api/v1/goals',
      headers: { cookie: cookieA },
    });
    expect(goalsRes.statusCode).toBe(200);
    const dailyGoal = goalsRes.json().find((g: { periodType: string }) => g.periodType === 'DAILY');
    expect(dailyGoal.currentValue).toBeGreaterThanOrEqual(1.5);
    expect(dailyGoal.progressPercent).toBeGreaterThanOrEqual(50);

    // Dashboard Live conectado
    const dashRes = await app.inject({
      method: 'GET',
      url: '/api/v1/dashboard?period=7d',
      headers: { cookie: cookieA },
    });
    expect(dashRes.statusCode).toBe(200);
    const dash = dashRes.json();
    expect(dash.isDemo).toBe(false);
    expect(dash.dataSource).toBe('live');
    expect(dash.kpis.netHoursToday).toBeGreaterThanOrEqual(1.5);
    expect(dash.examCountdown.title).toBe('TRF 1ª Região');
    expect(dash.dailyPlan.length).toBeGreaterThan(0);
    for (const block of dash.dailyPlan) {
      const [startStr, endStr] = block.scheduledWindow.split(' — ');
      const [sh, sm] = startStr.split(':').map(Number);
      const [eh, em] = endStr.split(':').map(Number);
      const diffMins = (eh * 60 + em - (sh * 60 + sm) + 1440) % 1440;
      expect(diffMins).toBe(block.plannedMinutes);
    }
  });
});
