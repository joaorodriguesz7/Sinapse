import {
  computeDaysUntil,
  type DashboardPeriod,
  type DashboardSummary,
} from '@sinapse/shared';

const BASE_SUBJECTS = [
  {
    id: 'subj-const',
    name: 'Direito Constitucional',
    color: '#B8A6FF',
    netHours: 14.5,
    questionsSolved: 210,
    accuracyPercent: 86,
    completionPercent: 72,
  },
  {
    id: 'subj-adm',
    name: 'Direito Administrativo',
    color: '#7DD3FC',
    netHours: 11.2,
    questionsSolved: 175,
    accuracyPercent: 79,
    completionPercent: 64,
  },
  {
    id: 'subj-port',
    name: 'Língua Portuguesa',
    color: '#86EFAC',
    netHours: 9.8,
    questionsSolved: 194,
    accuracyPercent: 83,
    completionPercent: 68,
  },
  {
    id: 'subj-rlm',
    name: 'Raciocínio Lógico',
    color: '#FCD34D',
    netHours: 6.4,
    questionsSolved: 112,
    accuracyPercent: 63,
    completionPercent: 45,
  },
  {
    id: 'subj-info',
    name: 'Tecnologia & Dados',
    color: '#FDA4AF',
    netHours: 7.3,
    questionsSolved: 138,
    accuracyPercent: 77,
    completionPercent: 58,
  },
];

const PERIOD_MULTIPLIER: Record<DashboardPeriod, number> = {
  today: 0.16,
  '7d': 1,
  '30d': 3.9,
  '90d': 11.2,
};

function buildTrendSeries(period: DashboardPeriod) {
  if (period === 'today') {
    return [
      { label: '08h', dateIso: '2026-11-28T08:00:00-03:00', netHours: 1.0, plannedHours: 1.0, questionsSolved: 18, accuracyPercent: 83 },
      { label: '10h', dateIso: '2026-11-28T10:00:00-03:00', netHours: 0.9, plannedHours: 1.0, questionsSolved: 14, accuracyPercent: 79 },
      { label: '14h', dateIso: '2026-11-28T14:00:00-03:00', netHours: 0.8, plannedHours: 1.0, questionsSolved: 16, accuracyPercent: 88 },
      { label: '19h', dateIso: '2026-11-28T19:00:00-03:00', netHours: 0.0, plannedHours: 0.5, questionsSolved: 0, accuracyPercent: 0 },
    ];
  }

  if (period === '30d') {
    return [
      { label: 'Sem 1', dateIso: '2026-11-01', netHours: 18.2, plannedHours: 20, questionsSolved: 210, accuracyPercent: 74 },
      { label: 'Sem 2', dateIso: '2026-11-08', netHours: 21.4, plannedHours: 20, questionsSolved: 268, accuracyPercent: 77 },
      { label: 'Sem 3', dateIso: '2026-11-15', netHours: 19.6, plannedHours: 22, questionsSolved: 245, accuracyPercent: 79 },
      { label: 'Sem 4', dateIso: '2026-11-22', netHours: 23.1, plannedHours: 22, questionsSolved: 312, accuracyPercent: 82 },
    ];
  }

  if (period === '90d') {
    return [
      { label: 'Set', dateIso: '2026-09-01', netHours: 72.5, plannedHours: 80, questionsSolved: 840, accuracyPercent: 71 },
      { label: 'Out', dateIso: '2026-10-01', netHours: 84.0, plannedHours: 84, questionsSolved: 1020, accuracyPercent: 76 },
      { label: 'Nov', dateIso: '2026-11-01', netHours: 82.3, plannedHours: 84, questionsSolved: 1035, accuracyPercent: 81 },
    ];
  }

  return [
    { label: 'Seg', dateIso: '2026-11-22', netHours: 3.2, plannedHours: 3.5, questionsSolved: 45, accuracyPercent: 78 },
    { label: 'Ter', dateIso: '2026-11-23', netHours: 2.8, plannedHours: 3.5, questionsSolved: 38, accuracyPercent: 76 },
    { label: 'Qua', dateIso: '2026-11-24', netHours: 4.1, plannedHours: 3.5, questionsSolved: 60, accuracyPercent: 83 },
    { label: 'Qui', dateIso: '2026-11-25', netHours: 3.4, plannedHours: 3.5, questionsSolved: 42, accuracyPercent: 79 },
    { label: 'Sex', dateIso: '2026-11-26', netHours: 3.9, plannedHours: 3.5, questionsSolved: 54, accuracyPercent: 84 },
    { label: 'Sáb', dateIso: '2026-11-27', netHours: 4.4, plannedHours: 4.0, questionsSolved: 68, accuracyPercent: 81 },
    { label: 'Hoje', dateIso: '2026-11-28', netHours: 2.7, plannedHours: 3.5, questionsSolved: 48, accuracyPercent: 83 },
  ];
}

export function buildApiDemoDashboard(period: DashboardPeriod): DashboardSummary {
  const factor = PERIOD_MULTIPLIER[period];
  const subjectsBreakdown = BASE_SUBJECTS.map((subject) => ({
    ...subject,
    netHours: Number((subject.netHours * factor).toFixed(1)),
    questionsSolved: Math.max(8, Math.round(subject.questionsSolved * factor)),
  }));

  const sortedByAccuracy = [...subjectsBreakdown].sort(
    (a, b) => b.accuracyPercent - a.accuracyPercent,
  );
  const bestSubject = sortedByAccuracy[0]!;
  const worstSubject = sortedByAccuracy[sortedByAccuracy.length - 1]!;

  const totalQuestionsSolved = subjectsBreakdown.reduce(
    (sum, item) => sum + item.questionsSolved,
    0,
  );

  const examTarget = new Date(Date.now() + 74 * 86_400_000).toISOString();

  return {
    isDemo: true,
    dataSource: 'api-demo',
    period,
    timezone: 'America/Sao_Paulo',
    generatedAtIso: new Date().toISOString(),
    kpis: {
      netHoursToday: 2.7,
      dailyGoalHours: 3.5,
      dailyGoalProgressPercent: 77,
      netHoursWeek: 24.5,
      weeklyGoalHours: 25.0,
      weeklyGoalProgressPercent: 98,
      netHoursMonth: 86.4,
      streakDays: 14,
      totalQuestionsSolved,
      accuracyPercent: period === '90d' ? 76.8 : period === '30d' ? 78.9 : 80.2,
      previousPeriodHoursDeltaPercent: period === 'today' ? 12.5 : 14.2,
      previousPeriodAccuracyDeltaPoints: 3.4,
    },
    bestSubject,
    worstSubject,
    subjectsBreakdown,
    trendSeries: buildTrendSeries(period),
    dailyPlan: [
      {
        id: 'plan-1',
        subjectId: 'subj-const',
        subjectName: 'Direito Constitucional',
        subjectColor: '#B8A6FF',
        topicTitle: 'Controle de Constitucionalidade — ADPF e ADI',
        studyType: 'THEORY',
        plannedMinutes: 60,
        scheduledWindow: '08:00 — 09:00',
        completed: true,
      },
      {
        id: 'plan-2',
        subjectId: 'subj-rlm',
        subjectName: 'Raciocínio Lógico',
        subjectColor: '#FCD34D',
        topicTitle: 'Probabilidade Condicional — Bateria Cebraspe',
        studyType: 'QUESTIONS',
        plannedMinutes: 50,
        scheduledWindow: '10:30 — 11:20',
        completed: true,
      },
      {
        id: 'plan-3',
        subjectId: 'subj-adm',
        subjectName: 'Direito Administrativo',
        subjectColor: '#7DD3FC',
        topicTitle: 'Lei 14.133/21 — Modalidades de Licitação',
        studyType: 'REVIEW',
        plannedMinutes: 40,
        scheduledWindow: '15:00 — 15:40',
        completed: false,
      },
      {
        id: 'plan-4',
        subjectId: 'subj-port',
        subjectName: 'Língua Portuguesa',
        subjectColor: '#86EFAC',
        topicTitle: 'Sintaxe de Período Composto — Questões FGV',
        studyType: 'QUESTIONS',
        plannedMinutes: 50,
        scheduledWindow: '19:00 — 19:50',
        completed: false,
      },
    ],
    upcomingReviews: [
      {
        id: 'rev-1',
        subjectName: 'Raciocínio Lógico',
        subjectColor: '#FCD34D',
        topicTitle: 'Tabela-Verdade e Equivalências',
        intervalLabel: '7 dias',
        dueAtLabel: 'Hoje, 16:00',
        status: 'TODAY',
      },
      {
        id: 'rev-2',
        subjectName: 'Direito Constitucional',
        subjectColor: '#B8A6FF',
        topicTitle: 'Remédios Constitucionais',
        intervalLabel: '15 dias',
        dueAtLabel: 'Atrasada · Ontem',
        status: 'OVERDUE',
      },
      {
        id: 'rev-3',
        subjectName: 'Tecnologia & Dados',
        subjectColor: '#FDA4AF',
        topicTitle: 'Normalização e Índices SQL',
        intervalLabel: '24 horas',
        dueAtLabel: 'Amanhã, 09:00',
        status: 'UPCOMING',
      },
    ],
    examCountdown: {
      title: 'Prova Alvo (Demonstração)',
      institution: 'Banca FGV / Cebraspe',
      targetDateIso: examTarget,
      daysRemaining: computeDaysUntil(examTarget) ?? 74,
    },
  };
}
