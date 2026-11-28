import type { AnalyticsPeriod, AnalyticsResponse } from '@sinapse/shared';
import type {
  AuthRepository,
  CalendarRepository,
  GoalRepository,
  MistakeRepository,
  QuestionRepository,
  ReviewRepository,
  StudySessionRepository,
  SubjectRepository,
} from '../repositories/contracts.js';

function getDateKeyInTz(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function shiftDateKey(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d! + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function periodStartDate(period: AnalyticsPeriod, now: Date): Date {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (period === '7d') {
    start.setDate(start.getDate() - 6);
    return start;
  }
  if (period === '30d') {
    start.setDate(start.getDate() - 29);
    return start;
  }
  if (period === '90d') {
    start.setDate(start.getDate() - 89);
    return start;
  }
  return new Date(0);
}

function formatGoalTargetLabel(targetValue: number, metricType: string): string {
  switch (metricType) {
    case 'NET_HOURS':
      return `${targetValue}h líquidas`;
    case 'QUESTIONS_COUNT':
      return `${targetValue} questões`;
    case 'ACCURACY_PERCENT':
      return `${targetValue}% de acertos`;
    case 'TOPIC_COMPLETION':
      return `${targetValue}% do conteúdo`;
    default:
      return String(targetValue);
  }
}

const STUDY_TYPE_LABELS: Record<string, string> = {
  THEORY: 'Teoria',
  QUESTIONS: 'Questões',
  REVIEW: 'Revisão',
  MOCK_EXAM: 'Simulado',
};

export class AnalyticsService {
  constructor(
    private readonly authRepo: AuthRepository,
    private readonly subjectRepo: SubjectRepository,
    private readonly sessionRepo: StudySessionRepository,
    private readonly questionRepo: QuestionRepository,
    private readonly reviewRepo: ReviewRepository,
    private readonly goalRepo: GoalRepository,
    private readonly mistakeRepo: MistakeRepository,
    private readonly calendarRepo: CalendarRepository,
  ) {}

  async getAnalytics(userId: string, period: AnalyticsPeriod): Promise<AnalyticsResponse> {
    const now = new Date();
    const since = periodStartDate(period, now);

    const [
      user,
      subjects,
      topics,
      allSessions,
      allQuestions,
      reviews,
      goals,
      mistakes,
      calendarEvents,
    ] = await Promise.all([
      this.authRepo.findUserById(userId),
      this.subjectRepo.listSubjects(userId),
      this.subjectRepo.listTopics(userId),
      this.sessionRepo.listCompletedSessionsSince(userId, new Date(0)),
      this.questionRepo.listQuestionLogs(userId),
      this.reviewRepo.listReviews(userId, {}),
      this.goalRepo.listGoals(userId),
      this.mistakeRepo.listMistakeNotes(userId),
      this.calendarRepo.listEvents(userId, { from: since, to: now }),
    ]);

    const timezone = user?.preferences.timezone || 'America/Sao_Paulo';
    const todayKey = getDateKeyInTz(now, timezone);
    const periodStartKey =
      period === '7d'
        ? shiftDateKey(todayKey, -6)
        : period === '30d'
          ? shiftDateKey(todayKey, -29)
          : period === '90d'
            ? shiftDateKey(todayKey, -89)
            : '1970-01-01';

    const dailyTargetHours = user?.preferences.dailyHoursTarget ?? 3;
    const periodSessions = allSessions.filter(
      (s) => getDateKeyInTz(s.startedAt, timezone) >= periodStartKey,
    );
    const periodQuestions = allQuestions.filter(
      (q) => getDateKeyInTz(q.solvedAt, timezone) >= periodStartKey,
    );

    // 1. Hours Evolution (Area + Planned vs Actual line)
    const chartDays = period === '7d' ? 7 : period === '30d' ? 14 : period === '90d' ? 30 : 14;
    const hoursEvolution = Array.from({ length: chartDays }, (_, idx) => {
      const key = shiftDateKey(todayKey, -(chartDays - 1 - idx));
      const [, m, d] = key.split('-');
      const daySeconds = allSessions
        .filter((s) => getDateKeyInTz(s.startedAt, timezone) === key)
        .reduce((acc, s) => acc + s.netDurationSeconds, 0);
      return {
        dateIso: key,
        label: `${d}/${m}`,
        plannedHours: dailyTargetHours,
        actualHours: Number((daySeconds / 3600).toFixed(2)),
      };
    });

    // 2. Hours by Subject + 3. Time Distribution
    const totalPeriodSeconds = periodSessions.reduce((acc, s) => acc + s.netDurationSeconds, 0);
    const totalMinutes = Math.round(totalPeriodSeconds / 60);
    const hoursBySubject = subjects.map((subj) => {
      const seconds = periodSessions
        .filter((s) => s.subjectId === subj.id)
        .reduce((acc, s) => acc + s.netDurationSeconds, 0);
      const hours = Number((seconds / 3600).toFixed(2));
      const totalWeight = subjects.reduce((acc, s) => acc + s.weight, 0) || 1;
      const targetHours = Number(
        (((subj.weight / totalWeight) * (user?.preferences.weeklyHoursTarget ?? 18))).toFixed(1),
      );
      return {
        subjectId: subj.id,
        subjectName: subj.name,
        color: subj.color,
        hours,
        targetHours,
      };
    });

    const timeDistribution = subjects
      .map((subj) => {
        const seconds = periodSessions
          .filter((s) => s.subjectId === subj.id)
          .reduce((acc, s) => acc + s.netDurationSeconds, 0);
        const minutes = Math.round(seconds / 60);
        return {
          subjectId: subj.id,
          subjectName: subj.name,
          color: subj.color,
          minutes,
          percentage: totalMinutes > 0 ? Math.round((minutes / totalMinutes) * 100) : 0,
        };
      })
      .filter((item) => item.minutes > 0 || subjects.length <= 6);

    // 4. Consistency Heatmap (84 days)
    const minutesByDay = new Map<string, number>();
    for (const s of allSessions) {
      const key = getDateKeyInTz(s.startedAt, timezone);
      minutesByDay.set(key, (minutesByDay.get(key) ?? 0) + Math.round(s.netDurationSeconds / 60));
    }
    const consistencyHeatmap = Array.from({ length: 84 }, (_, idx) => {
      const key = shiftDateKey(todayKey, -(83 - idx));
      const minutes = minutesByDay.get(key) ?? 0;
      const level =
        minutes === 0 ? 0 : minutes < 45 ? 1 : minutes < 120 ? 2 : minutes < 210 ? 3 : 4;
      return { dateIso: key, minutes, level };
    });

    // 5. Subject Radar
    const maxSubjectSeconds = Math.max(
      3600,
      ...subjects.map((subj) =>
        periodSessions
          .filter((s) => s.subjectId === subj.id)
          .reduce((acc, s) => acc + s.netDurationSeconds, 0),
      ),
    );
    const subjectRadar = subjects.slice(0, 8).map((subj) => {
      const subjTopics = topics.filter((t) => t.subjectId === subj.id);
      const masteryPct =
        subjTopics.length > 0
          ? Math.round((subjTopics.filter((t) => t.isCompleted).length / subjTopics.length) * 100)
          : 0;
      const subjQuestions = periodQuestions.filter((q) => q.subjectId === subj.id);
      const qTotal = subjQuestions.reduce((acc, q) => acc + q.totalQuestions, 0);
      const qCorrect = subjQuestions.reduce((acc, q) => acc + q.correctCount, 0);
      const accuracyPct = qTotal > 0 ? Math.round((qCorrect / qTotal) * 100) : 0;
      const seconds = periodSessions
        .filter((s) => s.subjectId === subj.id)
        .reduce((acc, s) => acc + s.netDurationSeconds, 0);
      const hoursScore = Math.round((seconds / maxSubjectSeconds) * 100);
      return {
        subjectName: subj.name,
        masteryPct,
        accuracyPct,
        hoursScore,
      };
    });

    // 6. Accuracy Evolution
    const accuracyBuckets = new Map<string, { label: string; correct: number; total: number }>();
    for (const q of [...periodQuestions].sort(
      (a, b) => a.solvedAt.getTime() - b.solvedAt.getTime(),
    )) {
      const key = getDateKeyInTz(q.solvedAt, timezone);
      const [, m, d] = key.split('-');
      const current = accuracyBuckets.get(key) ?? {
        label: `${d}/${m}`,
        correct: 0,
        total: 0,
      };
      current.correct += q.correctCount;
      current.total += q.totalQuestions;
      accuracyBuckets.set(key, current);
    }
    const accuracyEvolution = Array.from(accuracyBuckets.entries()).map(([dateIso, val]) => ({
      dateIso,
      label: val.label,
      accuracyPct: val.total > 0 ? Math.round((val.correct / val.total) * 100) : 0,
      questionsCount: val.total,
    }));

    // 7. Planned vs Actual
    const plannedCalendarMinutes = calendarEvents
      .filter((e) => e.eventType === 'STUDY_SESSION' || e.eventType === 'REVIEW')
      .reduce((acc, e) => acc + Math.max(0, Math.round((e.endsAt.getTime() - e.startsAt.getTime()) / 60000)), 0);
    const fallbackPlanned = Math.round(dailyTargetHours * 60 * (period === '7d' ? 7 : period === '90d' ? 90 : 30));
    const plannedMinutes = plannedCalendarMinutes > 0 ? plannedCalendarMinutes : fallbackPlanned;
    const adherencePct =
      plannedMinutes > 0 ? Math.min(200, Math.round((totalMinutes / plannedMinutes) * 100)) : 0;

    // 8. Completed Goals History
    const completedGoalsHistory = goals
      .filter((g) => g.isCompleted || g.currentValue >= g.targetValue)
      .slice(0, 8)
      .map((g) => ({
        id: g.id,
        title: g.title,
        targetLabel: formatGoalTargetLabel(g.targetValue, g.metricType),
        completedAt: g.createdAt.toISOString(),
      }));

    // 9. Streaks & Productivity Indicators (paridade com DashboardService)
    const studiedDayTotals = new Map<string, number>();
    for (const s of allSessions) {
      const key = getDateKeyInTz(s.startedAt, timezone);
      studiedDayTotals.set(key, (studiedDayTotals.get(key) ?? 0) + s.netDurationSeconds);
    }
    const studiedDayKeys = new Set(
      Array.from(studiedDayTotals.entries())
        .filter(([, seconds]) => seconds > 0)
        .map(([key]) => key),
    );
    let currentStreakDays = 0;
    let cursorKey = studiedDayKeys.has(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
    while (studiedDayKeys.has(cursorKey)) {
      currentStreakDays += 1;
      cursorKey = shiftDateKey(cursorKey, -1);
    }

    const sortedDays = Array.from(studiedDayKeys).sort();
    let longestStreakDays = 0;
    let run = 0;
    let prevMs: number | null = null;
    for (const key of sortedDays) {
      const ms = new Date(`${key}T00:00:00Z`).getTime();
      if (prevMs !== null && ms - prevMs === 86400000) {
        run += 1;
      } else {
        run = 1;
      }
      if (run > longestStreakDays) longestStreakDays = run;
      prevMs = ms;
    }

    const totalNetHours = Number((totalPeriodSeconds / 3600).toFixed(2));
    const avgSessionMinutes =
      periodSessions.length > 0 ? Math.round(totalMinutes / periodSessions.length) : 0;
    const periodQuestionsCount = periodQuestions.reduce((acc, q) => acc + q.totalQuestions, 0);
    const questionsPerHour =
      totalNetHours > 0 ? Number((periodQuestionsCount / totalNetHours).toFixed(1)) : 0;
    const resolvedMistakesRatePct =
      mistakes.length > 0
        ? Math.round((mistakes.filter((m) => m.isResolved).length / mistakes.length) * 100)
        : 0;

    // 10. Study Type Distribution
    const studyTypeDistribution = (['THEORY', 'QUESTIONS', 'REVIEW', 'MOCK_EXAM'] as const).map(
      (studyType) => {
        const minutes = Math.round(
          periodSessions
            .filter((s) => s.studyType === studyType)
            .reduce((acc, s) => acc + s.netDurationSeconds, 0) / 60,
        );
        return {
          studyType,
          label: STUDY_TYPE_LABELS[studyType] ?? studyType,
          minutes,
          percentage: totalMinutes > 0 ? Math.round((minutes / totalMinutes) * 100) : 0,
        };
      },
    );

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
        actualMinutes: totalMinutes,
        adherencePct,
        sessionsCount: periodSessions.length,
        reviewsCompleted: reviews.filter((r) => r.status === 'COMPLETED').length,
        reviewsPending: reviews.filter((r) => r.status === 'PENDING').length,
      },
      completedGoalsHistory,
      productivityIndicators: {
        avgSessionMinutes,
        longestStreakDays,
        currentStreakDays,
        questionsPerHour,
        resolvedMistakesRatePct,
        totalNetHours,
      },
      studyTypeDistribution,
    };
  }
}
