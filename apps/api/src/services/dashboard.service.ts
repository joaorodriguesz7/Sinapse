import {
  computeDaysUntil,
  type DashboardPeriod,
  type DashboardSummary,
} from '@sinapse/shared';
import { AppError } from '../domain/errors.js';
import type {
  AuthRepository,
  DashboardRepository,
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

function getHourLabelInTz(date: Date, timezone: string): string {
  return `${new Intl.DateTimeFormat('pt-BR', {
    timeZone: timezone,
    hour: '2-digit',
    hour12: false,
  }).format(date)}h`;
}

function shiftDateKey(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d! + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export class DashboardService {
  constructor(
    private readonly authRepo: AuthRepository,
    private readonly subjectRepo: SubjectRepository,
    private readonly sessionRepo: StudySessionRepository,
    private readonly dashboardRepo: DashboardRepository,
  ) {}

  async getLiveDashboard(userId: string, period: DashboardPeriod): Promise<DashboardSummary> {
    const user = await this.authRepo.findUserById(userId);
    if (!user) {
      throw new AppError('Usuário não encontrado.', 404, 'USER_NOT_FOUND');
    }

    const timezone = user.preferences.timezone || 'America/Sao_Paulo';
    const now = new Date();
    const todayKey = getDateKeyInTz(now, timezone);

    const periodDays = period === 'today' ? 1 : period === '7d' ? 7 : period === '30d' ? 30 : 90;
    const lookbackSince = new Date(now.getTime() - (Math.max(periodDays * 2, 90) + 2) * 86_400_000);

    const [subjects, allTopics, sessions, questionAggs, primaryExam, pendingReviews] =
      await Promise.all([
        this.subjectRepo.listSubjects(userId),
        this.subjectRepo.listTopics(userId),
        this.sessionRepo.listCompletedSessionsSince(userId, lookbackSince),
        this.dashboardRepo.listQuestionAggregates(userId),
        this.dashboardRepo.getPrimaryExam(userId),
        this.dashboardRepo.listPendingReviews(userId, 5),
      ]);

    // Horas hoje, semana e mês
    const weekStartKey = shiftDateKey(todayKey, -6);
    const monthStartKey = `${todayKey.slice(0, 7)}-01`;

    let secToday = 0;
    let secWeek = 0;
    let secMonth = 0;
    let secPeriod = 0;
    let secPrevPeriod = 0;

    const periodStartKey = shiftDateKey(todayKey, -(periodDays - 1));
    const prevPeriodStartKey = shiftDateKey(periodStartKey, -periodDays);

    const dayTotals = new Map<string, number>();

    for (const sess of sessions) {
      const key = getDateKeyInTz(sess.startedAt, timezone);
      dayTotals.set(key, (dayTotals.get(key) ?? 0) + sess.netDurationSeconds);

      if (key === todayKey) secToday += sess.netDurationSeconds;
      if (key >= weekStartKey) secWeek += sess.netDurationSeconds;
      if (key >= monthStartKey) secMonth += sess.netDurationSeconds;
      if (key >= periodStartKey) secPeriod += sess.netDurationSeconds;
      else if (key >= prevPeriodStartKey && key < periodStartKey) {
        secPrevPeriod += sess.netDurationSeconds;
      }
    }

    // Sequência consecutiva de dias estudados
    let streakDays = 0;
    let cursorKey = (dayTotals.get(todayKey) ?? 0) > 0 ? todayKey : shiftDateKey(todayKey, -1);
    while ((dayTotals.get(cursorKey) ?? 0) > 0) {
      streakDays++;
      cursorKey = shiftDateKey(cursorKey, -1);
    }

    const netHoursToday = Number((secToday / 3600).toFixed(2));
    const netHoursWeek = Number((secWeek / 3600).toFixed(2));
    const netHoursMonth = Number((secMonth / 3600).toFixed(2));
    const dailyGoalHours = user.preferences.dailyHoursTarget;
    const weeklyGoalHours = user.preferences.weeklyHoursTarget;

    const previousPeriodHoursDeltaPercent =
      secPrevPeriod > 0
        ? Number((((secPeriod - secPrevPeriod) / secPrevPeriod) * 100).toFixed(1))
        : secPeriod > 0
          ? 100
          : 0;

    // Questões & Acertos
    const periodQuestions = questionAggs.filter(
      (q) => getDateKeyInTz(q.solvedAt, timezone) >= periodStartKey,
    );
    const totalQuestionsSolved = periodQuestions.reduce((acc, q) => acc + q.totalQuestions, 0);
    const totalCorrect = periodQuestions.reduce((acc, q) => acc + q.correctCount, 0);
    const accuracyPercent =
      totalQuestionsSolved > 0
        ? Number(((totalCorrect / totalQuestionsSolved) * 100).toFixed(1))
        : 0;

    const prevQuestions = questionAggs.filter((q) => {
      const k = getDateKeyInTz(q.solvedAt, timezone);
      return k >= prevPeriodStartKey && k < periodStartKey;
    });
    const prevTotalQ = prevQuestions.reduce((acc, q) => acc + q.totalQuestions, 0);
    const prevCorrectQ = prevQuestions.reduce((acc, q) => acc + q.correctCount, 0);
    const prevAccuracy = prevTotalQ > 0 ? (prevCorrectQ / prevTotalQ) * 100 : 0;
    const previousPeriodAccuracyDeltaPoints =
      prevTotalQ > 0 ? Number((accuracyPercent - prevAccuracy).toFixed(1)) : 0;

    // Breakdown por disciplina no período
    const subjectsBreakdown = subjects.map((subj) => {
      const subjSec = sessions
        .filter(
          (s) => s.subjectId === subj.id && getDateKeyInTz(s.startedAt, timezone) >= periodStartKey,
        )
        .reduce((acc, s) => acc + s.netDurationSeconds, 0);
      const subjQ = periodQuestions.filter((q) => q.subjectId === subj.id);
      const qCount = subjQ.reduce((acc, q) => acc + q.totalQuestions, 0);
      const qCorrect = subjQ.reduce((acc, q) => acc + q.correctCount, 0);
      const topicsOfSubj = allTopics.filter((t) => t.subjectId === subj.id);
      const doneTopics = topicsOfSubj.filter((t) => t.isCompleted).length;

      return {
        id: subj.id,
        name: subj.name,
        color: subj.color,
        netHours: Number((subjSec / 3600).toFixed(2)),
        questionsSolved: qCount,
        accuracyPercent: qCount > 0 ? Math.round((qCorrect / qCount) * 100) : 0,
        completionPercent:
          topicsOfSubj.length > 0 ? Math.round((doneTopics / topicsOfSubj.length) * 100) : 0,
      };
    });

    const rankedSubjects = [...subjectsBreakdown].sort(
      (a, b) =>
        b.accuracyPercent - a.accuracyPercent ||
        b.netHours - a.netHours ||
        b.completionPercent - a.completionPercent,
    );

    const bestSubject = rankedSubjects[0] ?? null;
    const worstSubject =
      rankedSubjects.length > 1 ? rankedSubjects[rankedSubjects.length - 1]! : rankedSubjects[0] ?? null;

    // Série temporal
    const trendSeries = this.buildTrendSeries(
      period,
      todayKey,
      timezone,
      dailyGoalHours,
      sessions,
      questionAggs,
    );

    // Planejamento sugerido do dia com horários consistentes com a duração configurada
    const periodStartMinutesMap: Record<string, number> = {
      MORNING: 8 * 60,
      AFTERNOON: 14 * 60,
      NIGHT: 19 * 60,
      FLEXIBLE: 9 * 60,
    };
    const plannedPerBlock = Math.max(
      30,
      Math.round((dailyGoalHours * 60) / Math.max(1, Math.min(4, subjects.length))),
    );
    const formatMinutesOfDay = (totalMins: number): string => {
      const wrapped = ((totalMins % 1440) + 1440) % 1440;
      const hh = String(Math.floor(wrapped / 60)).padStart(2, '0');
      const mm = String(wrapped % 60).padStart(2, '0');
      return `${hh}:${mm}`;
    };

    let cursorMinutes = periodStartMinutesMap[user.preferences.preferredPeriod] ?? 8 * 60;
    const dailyPlan = subjects.slice(0, 4).map((subj, idx) => {
      const completedToday = sessions.some(
        (s) => s.subjectId === subj.id && getDateKeyInTz(s.startedAt, timezone) === todayKey,
      );
      const firstOpenTopic = allTopics.find((t) => t.subjectId === subj.id && !t.isCompleted);
      const startLabel = formatMinutesOfDay(cursorMinutes);
      const endLabel = formatMinutesOfDay(cursorMinutes + plannedPerBlock);
      cursorMinutes += plannedPerBlock + 15;

      return {
        id: `live-plan-${subj.id}`,
        subjectId: subj.id,
        subjectName: subj.name,
        subjectColor: subj.color,
        topicTitle: firstOpenTopic?.title ?? 'Bloco prioritário da disciplina',
        studyType: idx % 2 === 0 ? ('THEORY' as const) : ('QUESTIONS' as const),
        plannedMinutes: plannedPerBlock,
        scheduledWindow: `${startLabel} — ${endLabel}`,
        completed: completedToday,
      };
    });

    const upcomingReviews = pendingReviews.map((r) => {
      const dueKey = getDateKeyInTz(r.dueAt, timezone);
      const status =
        dueKey < todayKey
          ? ('OVERDUE' as const)
          : dueKey === todayKey
            ? ('TODAY' as const)
            : ('UPCOMING' as const);
      const [, dueMonth, dueDay] = dueKey.split('-');
      return {
        id: r.id,
        subjectName: r.subjectName,
        subjectColor: r.subjectColor,
        topicTitle: r.topicTitle,
        intervalLabel: r.intervalDays === 1 ? '24 horas' : `${r.intervalDays} dias`,
        dueAtLabel: status === 'OVERDUE' ? 'Atrasada' : status === 'TODAY' ? 'Hoje' : `${dueDay}/${dueMonth}`,
        status,
      };
    });

    const examCountdown = primaryExam
      ? {
          title: primaryExam.title,
          institution: primaryExam.institution,
          targetDateIso: primaryExam.targetDate.toISOString(),
          daysRemaining: computeDaysUntil(primaryExam.targetDate.toISOString(), now) ?? 0,
        }
      : null;

    return {
      isDemo: false,
      dataSource: 'live',
      period,
      timezone,
      generatedAtIso: now.toISOString(),
      kpis: {
        netHoursToday,
        dailyGoalHours,
        dailyGoalProgressPercent: Math.min(
          100,
          Math.round((netHoursToday / Math.max(0.5, dailyGoalHours)) * 100),
        ),
        netHoursWeek,
        weeklyGoalHours,
        weeklyGoalProgressPercent: Math.min(
          100,
          Math.round((netHoursWeek / Math.max(1, weeklyGoalHours)) * 100),
        ),
        netHoursMonth,
        streakDays,
        totalQuestionsSolved,
        accuracyPercent,
        previousPeriodHoursDeltaPercent,
        previousPeriodAccuracyDeltaPoints,
      },
      bestSubject,
      worstSubject,
      subjectsBreakdown,
      trendSeries,
      dailyPlan,
      upcomingReviews,
      examCountdown,
    };
  }

  private buildTrendSeries(
    period: DashboardPeriod,
    todayKey: string,
    timezone: string,
    dailyGoalHours: number,
    sessions: Awaited<ReturnType<StudySessionRepository['listCompletedSessionsSince']>>,
    questionAggs: Awaited<ReturnType<DashboardRepository['listQuestionAggregates']>>,
  ) {
    if (period === 'today') {
      const buckets = ['08h', '12h', '16h', '20h'];
      return buckets.map((label, idx) => {
        const minH = idx * 6;
        const maxH = (idx + 1) * 6;
        const bucketSec = sessions
          .filter((s) => {
            if (getDateKeyInTz(s.startedAt, timezone) !== todayKey) return false;
            const hr = Number(getHourLabelInTz(s.startedAt, timezone).replace('h', ''));
            return hr >= minH && hr < maxH;
          })
          .reduce((acc, s) => acc + s.netDurationSeconds, 0);

        return {
          label,
          dateIso: `${todayKey}T${label.replace('h', ':00:00')}`,
          netHours: Number((bucketSec / 3600).toFixed(2)),
          plannedHours: Number((dailyGoalHours / 4).toFixed(2)),
          questionsSolved: 0,
          accuracyPercent: 0,
        };
      });
    }

    const daysCount = period === '7d' ? 7 : period === '30d' ? 10 : 12;
    const stepDays = period === '7d' ? 1 : period === '30d' ? 3 : 7;

    const points = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const endKey = shiftDateKey(todayKey, -(i * stepDays));
      const startKey = shiftDateKey(endKey, -(stepDays - 1));

      const bucketSec = sessions
        .filter((s) => {
          const k = getDateKeyInTz(s.startedAt, timezone);
          return k >= startKey && k <= endKey;
        })
        .reduce((acc, s) => acc + s.netDurationSeconds, 0);

      const bucketQ = questionAggs.filter((q) => {
        const k = getDateKeyInTz(q.solvedAt, timezone);
        return k >= startKey && k <= endKey;
      });
      const totalQ = bucketQ.reduce((acc, q) => acc + q.totalQuestions, 0);
      const correctQ = bucketQ.reduce((acc, q) => acc + q.correctCount, 0);

      const [, m, d] = endKey.split('-');
      points.push({
        label: i === 0 && period === '7d' ? 'Hoje' : `${d}/${m}`,
        dateIso: endKey,
        netHours: Number((bucketSec / 3600).toFixed(2)),
        plannedHours: Number((dailyGoalHours * stepDays).toFixed(1)),
        questionsSolved: totalQ,
        accuracyPercent: totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0,
      });
    }
    return points;
  }
}
