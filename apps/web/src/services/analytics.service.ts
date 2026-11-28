import type { AnalyticsPeriod, AnalyticsResponse } from '@sinapse/shared';
import { apiRequest } from './api-client';
import { loadLocalCalendarEvents } from './calendar.service';
import { listGoals } from './goals.service';
import { loadLocalMistakeNotes } from './mistakes.service';
import { loadLocalQuestionLogs } from './questions.service';
import { loadLocalReviews } from './reviews.service';
import { loadLocalSessionHistory } from './study-sessions.service';
import { loadLocalSubjects } from './subjects.service';

function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function fetchAnalytics(
  isAuthenticated: boolean,
  period: AnalyticsPeriod,
): Promise<AnalyticsResponse> {
  if (isAuthenticated) {
    return apiRequest<AnalyticsResponse>(`/api/v1/analytics?period=${period}`);
  }

  const subjects = loadLocalSubjects();
  const sessions = loadLocalSessionHistory();
  const questions = loadLocalQuestionLogs();
  const reviews = loadLocalReviews();
  const mistakes = loadLocalMistakeNotes();
  const calendar = loadLocalCalendarEvents();
  const goals = await listGoals(false);

  const now = new Date();
  const chartDays = period === '7d' ? 7 : period === '30d' ? 14 : period === '90d' ? 30 : 14;
  const hoursEvolution = Array.from({ length: chartDays }, (_, idx) => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (chartDays - 1 - idx));
    const key = dayKey(d);
    const sessionSec = sessions
      .filter((s) => dayKey(new Date(s.startedAt)) === key)
      .reduce((acc, s) => acc + s.netDurationSeconds, 0);
    const baseline = Number((1.8 + ((idx * 7) % 19) * 0.12).toFixed(2));
    return {
      dateIso: key,
      label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      plannedHours: 3,
      actualHours: sessionSec > 0 ? Number((sessionSec / 3600).toFixed(2)) : baseline,
    };
  });

  const hoursBySubject = subjects.map((subj) => {
    const extraSec = sessions
      .filter((s) => !s.id.startsWith('demo-sess-') && s.subjectId === subj.id)
      .reduce((acc, s) => acc + s.netDurationSeconds, 0);
    const hours = Number((subj.netHours + extraSec / 3600).toFixed(2));
    return {
      subjectId: subj.id,
      subjectName: subj.name,
      color: subj.color,
      hours,
      targetHours: Number((subj.weight * 6).toFixed(1)),
    };
  });

  const totalMinutes = hoursBySubject.reduce((acc, s) => acc + Math.round(s.hours * 60), 0);
  const timeDistribution = hoursBySubject.map((s) => {
    const minutes = Math.round(s.hours * 60);
    return {
      subjectId: s.subjectId,
      subjectName: s.subjectName,
      color: s.color,
      minutes,
      percentage: totalMinutes > 0 ? Math.round((minutes / totalMinutes) * 100) : 0,
    };
  });

  const consistencyHeatmap = Array.from({ length: 84 }, (_, idx) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (83 - idx));
    const key = dayKey(d);
    const sessionMin = Math.round(
      sessions
        .filter((s) => dayKey(new Date(s.startedAt)) === key)
        .reduce((acc, s) => acc + s.netDurationSeconds, 0) / 60,
    );
    const synthetic = idx % 6 === 0 ? 0 : 45 + ((idx * 31) % 165);
    const minutes = sessionMin > 0 ? sessionMin : synthetic;
    const level = minutes === 0 ? 0 : minutes < 45 ? 1 : minutes < 120 ? 2 : minutes < 200 ? 3 : 4;
    return { dateIso: key, minutes, level };
  });

  const maxHours = Math.max(1, ...hoursBySubject.map((s) => s.hours));
  const subjectRadar = subjects.slice(0, 6).map((subj) => {
    const h = hoursBySubject.find((x) => x.subjectId === subj.id)?.hours ?? subj.netHours;
    return {
      subjectName: subj.name,
      masteryPct: subj.completionPercent,
      accuracyPct: subj.accuracyPercent,
      hoursScore: Math.round((h / maxHours) * 100),
    };
  });

  const accuracyEvolution = [...questions]
    .sort((a, b) => new Date(a.solvedAt).getTime() - new Date(b.solvedAt).getTime())
    .map((q) => ({
      dateIso: q.solvedAt.slice(0, 10),
      label: new Date(q.solvedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      accuracyPct: q.accuracyPct,
      questionsCount: q.totalQuestions,
    }));

  const plannedMinutes = Math.max(
    1800,
    calendar.reduce(
      (acc, e) =>
        acc +
        Math.max(0, Math.round((new Date(e.endsAt).getTime() - new Date(e.startsAt).getTime()) / 60000)),
      0,
    ),
  );
  const actualMinutes = totalMinutes;

  const studyTypeLabels: Record<string, string> = {
    THEORY: 'Teoria',
    QUESTIONS: 'Questões',
    REVIEW: 'Revisão',
    MOCK_EXAM: 'Simulado',
  };
  const typeTotals = {
    THEORY: 0,
    QUESTIONS: 0,
    REVIEW: 0,
    MOCK_EXAM: 0,
  };
  for (const s of sessions) {
    typeTotals[s.studyType] += Math.round(s.netDurationSeconds / 60);
  }
  const typeSum = Object.values(typeTotals).reduce((a, b) => a + b, 0) || 1;
  const studyTypeDistribution = (['THEORY', 'QUESTIONS', 'REVIEW', 'MOCK_EXAM'] as const).map(
    (key) => ({
      studyType: key,
      label: studyTypeLabels[key] ?? key,
      minutes: typeTotals[key],
      percentage: Math.round((typeTotals[key] / typeSum) * 100),
    }),
  );

  const totalNetHours = Number((totalMinutes / 60).toFixed(2));
  const totalQ = questions.reduce((a, q) => a + q.totalQuestions, 0);

  return {
    period,
    hoursEvolution,
    hoursBySubject,
    timeDistribution,
    consistencyHeatmap,
    subjectRadar,
    accuracyEvolution,
    plannedVsActual: {
      plannedMinutes,
      actualMinutes,
      adherencePct: Math.min(200, Math.round((actualMinutes / plannedMinutes) * 100)),
      sessionsCount: sessions.length,
      reviewsCompleted: reviews.filter((r) => r.status === 'COMPLETED').length,
      reviewsPending: reviews.filter((r) => r.status === 'PENDING').length,
    },
    completedGoalsHistory: goals
      .filter((g) => g.isCompleted)
      .map((g) => ({
        id: g.id,
        title: g.title,
        targetLabel: `${g.targetValue} (${g.metricType})`,
        completedAt: g.createdAt,
      })),
    productivityIndicators: {
      avgSessionMinutes: sessions.length > 0 ? Math.round(typeSum / sessions.length) : 52,
      longestStreakDays: 14,
      currentStreakDays: 7,
      questionsPerHour: totalNetHours > 0 ? Number((totalQ / totalNetHours).toFixed(1)) : 0,
      resolvedMistakesRatePct:
        mistakes.length > 0
          ? Math.round((mistakes.filter((m) => m.isResolved).length / mistakes.length) * 100)
          : 0,
      totalNetHours,
    },
    studyTypeDistribution,
  };
}

export function downloadAnalyticsFile(
  data: AnalyticsResponse,
  format: 'json' | 'csv',
): void {
  let content = '';
  let mime = 'application/json;charset=utf-8';
  let filename = `sinapse-analytics-${data.period}.json`;

  if (format === 'json') {
    content = JSON.stringify(data, null, 2);
  } else {
    mime = 'text/csv;charset=utf-8';
    filename = `sinapse-analytics-${data.period}.csv`;
    const rows = [
      'disciplina;horas_liquidas;meta_horas',
      ...data.hoursBySubject.map(
        (s) => `${s.subjectName};${s.hours};${s.targetHours}`,
      ),
      '',
      'data;horas_planejadas;horas_realizadas',
      ...data.hoursEvolution.map((h) => `${h.dateIso};${h.plannedHours};${h.actualHours}`),
    ];
    content = rows.join('\n');
  }

  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
