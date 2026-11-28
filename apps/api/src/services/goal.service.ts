import type {
  CreateGoalInput,
  GoalItem,
  UpdateGoalInput,
} from '@sinapse/shared';
import { AppError } from '../domain/errors.js';
import type {
  AuthRepository,
  DashboardRepository,
  GoalRepository,
  StoredGoalRecord,
  StudySessionRepository,
  SubjectRepository,
} from '../repositories/contracts.js';

function startOfPeriodForGoal(periodType: GoalItem['periodType'], fallbackStart: Date, timezone: string): Date {
  const now = new Date();
  const ymd = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const [y, m, d] = ymd.split('-').map(Number);

  if (periodType === 'DAILY') {
    return new Date(Date.UTC(y!, m! - 1, d!, 3, 0, 0));
  }
  if (periodType === 'WEEKLY') {
    const dayOfWeek = new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay();
    const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    return new Date(Date.UTC(y!, m! - 1, d! - diffToMonday, 3, 0, 0));
  }
  if (periodType === 'MONTHLY') {
    return new Date(Date.UTC(y!, m! - 1, 1, 3, 0, 0));
  }
  return fallbackStart;
}

export class GoalService {
  constructor(
    private readonly goalRepo: GoalRepository,
    private readonly subjectRepo: SubjectRepository,
    private readonly sessionRepo: StudySessionRepository,
    private readonly dashboardRepo: DashboardRepository,
    private readonly authRepo: AuthRepository,
  ) {}

  async listGoals(userId: string): Promise<GoalItem[]> {
    const [user, goals, sessions, questionAggs, allTopics] = await Promise.all([
      this.authRepo.findUserById(userId),
      this.goalRepo.listGoals(userId),
      this.sessionRepo.listCompletedSessionsSince(userId, new Date(Date.now() - 120 * 86_400_000)),
      this.dashboardRepo.listQuestionAggregates(userId),
      this.subjectRepo.listTopics(userId),
    ]);

    const timezone = user?.preferences.timezone ?? 'America/Sao_Paulo';

    return goals.map((goal) => this.hydrateGoal(goal, timezone, sessions, questionAggs, allTopics));
  }

  async createGoal(userId: string, input: CreateGoalInput): Promise<GoalItem> {
    if (input.subjectId) {
      const subject = await this.subjectRepo.findSubjectById(userId, input.subjectId);
      if (!subject) {
        throw new AppError('Disciplina não encontrada.', 404, 'SUBJECT_NOT_FOUND');
      }
    }

    const created = await this.goalRepo.createGoal(userId, input);
    const list = await this.listGoals(userId);
    return list.find((g) => g.id === created.id)!;
  }

  async updateGoal(
    userId: string,
    goalId: string,
    input: UpdateGoalInput,
  ): Promise<GoalItem> {
    const updated = await this.goalRepo.updateGoal(userId, goalId, input);
    if (!updated) {
      throw new AppError('Meta não encontrada.', 404, 'GOAL_NOT_FOUND');
    }
    const list = await this.listGoals(userId);
    return list.find((g) => g.id === updated.id)!;
  }

  async deleteGoal(userId: string, goalId: string): Promise<void> {
    const deleted = await this.goalRepo.deleteGoal(userId, goalId);
    if (!deleted) {
      throw new AppError('Meta não encontrada.', 404, 'GOAL_NOT_FOUND');
    }
  }

  private hydrateGoal(
    goal: StoredGoalRecord,
    timezone: string,
    sessions: Awaited<ReturnType<StudySessionRepository['listCompletedSessionsSince']>>,
    questionAggs: Awaited<ReturnType<DashboardRepository['listQuestionAggregates']>>,
    allTopics: Awaited<ReturnType<SubjectRepository['listTopics']>>,
  ): GoalItem {
    const windowStart = startOfPeriodForGoal(goal.periodType, goal.startsAt, timezone);
    let computedCurrent = goal.currentValue;

    if (goal.metricType === 'NET_HOURS') {
      const seconds = sessions
        .filter(
          (s) =>
            s.startedAt.getTime() >= windowStart.getTime() &&
            (!goal.subjectId || s.subjectId === goal.subjectId),
        )
        .reduce((acc, s) => acc + s.netDurationSeconds, 0);
      computedCurrent = Number((seconds / 3600).toFixed(2));
    } else if (goal.metricType === 'QUESTIONS_COUNT') {
      computedCurrent = questionAggs
        .filter(
          (q) =>
            q.solvedAt.getTime() >= windowStart.getTime() &&
            (!goal.subjectId || q.subjectId === goal.subjectId),
        )
        .reduce((acc, q) => acc + q.totalQuestions, 0);
    } else if (goal.metricType === 'ACCURACY_PERCENT') {
      const filtered = questionAggs.filter(
        (q) =>
          q.solvedAt.getTime() >= windowStart.getTime() &&
          (!goal.subjectId || q.subjectId === goal.subjectId),
      );
      const total = filtered.reduce((acc, q) => acc + q.totalQuestions, 0);
      const correct = filtered.reduce((acc, q) => acc + q.correctCount, 0);
      computedCurrent = total > 0 ? Number(((correct / total) * 100).toFixed(1)) : 0;
    } else if (goal.metricType === 'TOPIC_COMPLETION') {
      const relevant = allTopics.filter((t) => !goal.subjectId || t.subjectId === goal.subjectId);
      const done = relevant.filter((t) => t.isCompleted).length;
      computedCurrent = relevant.length > 0 ? Math.round((done / relevant.length) * 100) : 0;
    }

    const effectiveCurrent = Math.max(goal.currentValue, computedCurrent);
    const progressPercent = Math.min(
      100,
      Math.round((effectiveCurrent / Math.max(0.01, goal.targetValue)) * 100),
    );
    const isCompleted = goal.isCompleted || effectiveCurrent >= goal.targetValue;

    return {
      id: goal.id,
      subjectId: goal.subjectId,
      subjectName: goal.subjectName,
      subjectColor: goal.subjectColor,
      title: goal.title,
      periodType: goal.periodType,
      metricType: goal.metricType,
      targetValue: goal.targetValue,
      currentValue: effectiveCurrent,
      progressPercent,
      startsAt: goal.startsAt.toISOString(),
      endsAt: goal.endsAt ? goal.endsAt.toISOString() : null,
      isCompleted,
      createdAt: goal.createdAt.toISOString(),
    };
  }
}
