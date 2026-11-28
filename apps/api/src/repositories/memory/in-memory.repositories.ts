import crypto from 'node:crypto';
import type {
  AuthUser,
  CreateGoalInput,
  CreateSubjectInput,
  CreateTopicInput,
  OnboardingPayload,
  PauseInterval,
  SessionStatus,
  StudyTimerMode,
  StudyType,
  TopicItem,
  UpdateGoalInput,
  UpdateSubjectInput,
  UpdateTopicInput,
} from '@sinapse/shared';
import type {
  AppRepositories,
  StoredExamRecord,
  StoredGoalRecord,
  StoredRefreshTokenRecord,
  StoredStudySessionRecord,
  StoredSubjectRecord,
  StoredTopicRecord,
  StoredUserRecord,
} from '../contracts.js';

function defaultPreferences(): AuthUser['preferences'] {
  return {
    objective: 'PUBLIC_EXAM',
    theme: 'DARK',
    glassQuality: 'HIGH',
    reducedMotion: false,
    timezone: 'America/Sao_Paulo',
    dailyHoursTarget: 3,
    weeklyHoursTarget: 18,
    availableWeekdays: [1, 2, 3, 4, 5, 6],
    preferredPeriod: 'MORNING',
    timerMode: 'POMODORO',
    pomodoroFocusMinutes: 50,
    pomodoroBreakMinutes: 10,
    reviewIntervalsDays: [1, 7, 15, 30, 60],
  };
}

/**
 * Repositórios In-Memory fiéis aos contratos Prisma para testes rápidos e determinísticos.
 */
export function createInMemoryRepositories(): AppRepositories {
  const users = new Map<string, StoredUserRecord>();
  const refreshTokens = new Map<string, StoredRefreshTokenRecord>();
  const subjects = new Map<string, StoredSubjectRecord>();
  const topics = new Map<string, StoredTopicRecord>();
  const sessions = new Map<string, StoredStudySessionRecord>();
  const goals = new Map<string, StoredGoalRecord>();
  const exams = new Map<string, StoredExamRecord & { userId: string }>();

  const toTopicItem = (t: StoredTopicRecord): TopicItem => ({
    id: t.id,
    subjectId: t.subjectId,
    parentTopicId: t.parentTopicId,
    title: t.title,
    orderIndex: t.orderIndex,
    isCompleted: t.isCompleted,
    completedAt: t.completedAt ? t.completedAt.toISOString() : null,
  });

  const hydrateSession = (s: StoredStudySessionRecord): StoredStudySessionRecord => {
    const subj = subjects.get(s.subjectId);
    const topic = s.topicId ? topics.get(s.topicId) : undefined;
    return {
      ...s,
      subjectName: subj?.name ?? s.subjectName,
      subjectColor: subj?.color ?? s.subjectColor,
      topicTitle: topic?.title ?? null,
    };
  };

  return {
    auth: {
      async findUserByEmail(email) {
        const normalized = email.trim().toLowerCase();
        for (const u of users.values()) {
          if (u.email === normalized) return u;
        }
        return null;
      },
      async findUserById(id) {
        return users.get(id) ?? null;
      },
      async createUser(input) {
        const id = `usr_${crypto.randomUUID()}`;
        const user: StoredUserRecord = {
          id,
          email: input.email.trim().toLowerCase(),
          name: input.name.trim(),
          passwordHash: input.passwordHash,
          avatarUrl: null,
          onboardingCompletedAt: null,
          createdAt: new Date(),
          preferences: defaultPreferences(),
        };
        users.set(id, user);
        return user;
      },
      async createRefreshToken(input) {
        const record: StoredRefreshTokenRecord = {
          id: `rt_${crypto.randomUUID()}`,
          userId: input.userId,
          tokenHash: input.tokenHash,
          familyId: input.familyId,
          userAgent: input.userAgent,
          ipAddress: input.ipAddress,
          expiresAt: input.expiresAt,
          revokedAt: null,
          replacedBy: null,
          createdAt: new Date(),
        };
        refreshTokens.set(record.tokenHash, record);
        return record;
      },
      async findRefreshTokenByHash(tokenHash) {
        return refreshTokens.get(tokenHash) ?? null;
      },
      async rotateRefreshToken(input) {
        for (const token of refreshTokens.values()) {
          if (token.id === input.oldTokenId) {
            token.revokedAt = new Date();
            token.replacedBy = input.newTokenHash;
          }
        }
        const created: StoredRefreshTokenRecord = {
          id: `rt_${crypto.randomUUID()}`,
          userId: input.userId,
          tokenHash: input.newTokenHash,
          familyId: input.familyId,
          userAgent: input.userAgent,
          ipAddress: input.ipAddress,
          expiresAt: input.expiresAt,
          revokedAt: null,
          replacedBy: null,
          createdAt: new Date(),
        };
        refreshTokens.set(created.tokenHash, created);
      },
      async revokeRefreshTokenByHash(tokenHash) {
        const token = refreshTokens.get(tokenHash);
        if (token && !token.revokedAt) {
          token.revokedAt = new Date();
        }
      },
      async revokeTokenFamily(familyId) {
        const now = new Date();
        for (const token of refreshTokens.values()) {
          if (token.familyId === familyId && !token.revokedAt) {
            token.revokedAt = now;
          }
        }
      },
    },

    subjects: {
      async listSubjects(userId) {
        return Array.from(subjects.values())
          .filter((s) => s.userId === userId && !s.isArchived)
          .sort((a, b) => b.priority - a.priority || a.createdAt.getTime() - b.createdAt.getTime());
      },
      async findSubjectById(userId, subjectId) {
        const subj = subjects.get(subjectId);
        return subj && subj.userId === userId ? subj : null;
      },
      async findSubjectByName(userId, name) {
        const target = name.trim().toLowerCase();
        for (const subj of subjects.values()) {
          if (subj.userId === userId && subj.name.toLowerCase() === target) {
            return subj;
          }
        }
        return null;
      },
      async createSubject(userId, input: CreateSubjectInput) {
        const record: StoredSubjectRecord = {
          id: `subj_${crypto.randomUUID()}`,
          userId,
          name: input.name.trim(),
          color: input.color,
          icon: input.icon,
          priority: input.priority,
          weight: input.weight,
          isArchived: false,
          createdAt: new Date(),
        };
        subjects.set(record.id, record);
        return record;
      },
      async updateSubject(userId, subjectId, input: UpdateSubjectInput) {
        const subj = subjects.get(subjectId);
        if (!subj || subj.userId !== userId) return null;
        const updated: StoredSubjectRecord = {
          ...subj,
          name: input.name !== undefined ? input.name.trim() : subj.name,
          color: input.color ?? subj.color,
          icon: input.icon ?? subj.icon,
          priority: input.priority ?? subj.priority,
          weight: input.weight ?? subj.weight,
          isArchived: input.isArchived ?? subj.isArchived,
        };
        subjects.set(subjectId, updated);
        return updated;
      },
      async deleteSubject(userId, subjectId) {
        const subj = subjects.get(subjectId);
        if (!subj || subj.userId !== userId) return false;
        subjects.delete(subjectId);
        for (const [tid, t] of topics.entries()) {
          if (t.subjectId === subjectId) topics.delete(tid);
        }
        for (const [sid, s] of sessions.entries()) {
          if (s.subjectId === subjectId) sessions.delete(sid);
        }
        return true;
      },
      async listTopics(userId, subjectId) {
        return Array.from(topics.values())
          .filter((t) => t.userId === userId && (!subjectId || t.subjectId === subjectId))
          .sort((a, b) => a.orderIndex - b.orderIndex);
      },
      async findTopicById(userId, topicId) {
        const topic = topics.get(topicId);
        return topic && topic.userId === userId ? topic : null;
      },
      async createTopic(userId, subjectId, input: CreateTopicInput) {
        const siblings = Array.from(topics.values()).filter(
          (t) => t.userId === userId && t.subjectId === subjectId,
        );
        const record: StoredTopicRecord = {
          id: `top_${crypto.randomUUID()}`,
          userId,
          subjectId,
          parentTopicId: input.parentTopicId ?? null,
          title: input.title.trim(),
          orderIndex: input.orderIndex ?? siblings.length,
          isCompleted: false,
          completedAt: null,
        };
        topics.set(record.id, record);
        return toTopicItem(record);
      },
      async updateTopic(userId, topicId, input: UpdateTopicInput) {
        const topic = topics.get(topicId);
        if (!topic || topic.userId !== userId) return null;
        const nextCompleted = input.isCompleted ?? topic.isCompleted;
        const updated: StoredTopicRecord = {
          ...topic,
          title: input.title !== undefined ? input.title.trim() : topic.title,
          orderIndex: input.orderIndex ?? topic.orderIndex,
          isCompleted: nextCompleted,
          completedAt:
            input.isCompleted === undefined
              ? topic.completedAt
              : nextCompleted
                ? new Date()
                : null,
        };
        topics.set(topicId, updated);
        return toTopicItem(updated);
      },
      async deleteTopic(userId, topicId) {
        const topic = topics.get(topicId);
        if (!topic || topic.userId !== userId) return false;
        topics.delete(topicId);
        for (const t of topics.values()) {
          if (t.parentTopicId === topicId) t.parentTopicId = null;
        }
        return true;
      },
    },

    sessions: {
      async findActiveSession(userId) {
        for (const s of sessions.values()) {
          if (s.userId === userId && (s.status === 'RUNNING' || s.status === 'PAUSED')) {
            return hydrateSession(s);
          }
        }
        return null;
      },
      async findSessionById(userId, sessionId) {
        const s = sessions.get(sessionId);
        return s && s.userId === userId ? hydrateSession(s) : null;
      },
      async listSessions(userId, filters) {
        return Array.from(sessions.values())
          .filter(
            (s) =>
              s.userId === userId &&
              s.status === 'COMPLETED' &&
              (!filters.subjectId || s.subjectId === filters.subjectId) &&
              (!filters.studyType || s.studyType === filters.studyType),
          )
          .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
          .slice(0, filters.limit)
          .map(hydrateSession);
      },
      async listCompletedSessionsSince(userId, since) {
        return Array.from(sessions.values())
          .filter(
            (s) =>
              s.userId === userId &&
              s.status === 'COMPLETED' &&
              s.startedAt.getTime() >= since.getTime(),
          )
          .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
          .map(hydrateSession);
      },
      async createRunningSession(userId, input) {
        const subj = subjects.get(input.subjectId)!;
        const topic = input.topicId ? topics.get(input.topicId) : undefined;
        const record: StoredStudySessionRecord = {
          id: `sess_${crypto.randomUUID()}`,
          userId,
          subjectId: input.subjectId,
          subjectName: subj.name,
          subjectColor: subj.color,
          topicId: input.topicId,
          topicTitle: topic?.title ?? null,
          studyType: input.studyType as StudyType,
          mode: input.mode as StudyTimerMode,
          status: 'RUNNING',
          startedAt: input.startedAt,
          endedAt: null,
          pausedAt: null,
          totalPausedSeconds: 0,
          netDurationSeconds: 0,
          pauseLog: [],
          notes: input.notes,
          isManual: false,
        };
        sessions.set(record.id, record);
        return record;
      },
      async createManualSession(userId, input) {
        const subj = subjects.get(input.subjectId)!;
        const topic = input.topicId ? topics.get(input.topicId) : undefined;
        const record: StoredStudySessionRecord = {
          id: `sess_${crypto.randomUUID()}`,
          userId,
          subjectId: input.subjectId,
          subjectName: subj.name,
          subjectColor: subj.color,
          topicId: input.topicId,
          topicTitle: topic?.title ?? null,
          studyType: input.studyType,
          mode: 'MANUAL',
          status: 'COMPLETED',
          startedAt: input.startedAt,
          endedAt: input.endedAt,
          pausedAt: null,
          totalPausedSeconds: input.totalPausedSeconds,
          netDurationSeconds: input.netDurationSeconds,
          pauseLog: [],
          notes: input.notes,
          isManual: true,
        };
        sessions.set(record.id, record);
        return record;
      },
      async updateSession(userId, sessionId, patch) {
        const s = sessions.get(sessionId);
        if (!s || s.userId !== userId) return null;
        const updated: StoredStudySessionRecord = {
          ...s,
          status: (patch.status ?? s.status) as SessionStatus,
          endedAt: patch.endedAt !== undefined ? patch.endedAt : s.endedAt,
          pausedAt: patch.pausedAt !== undefined ? patch.pausedAt : s.pausedAt,
          totalPausedSeconds: patch.totalPausedSeconds ?? s.totalPausedSeconds,
          netDurationSeconds: patch.netDurationSeconds ?? s.netDurationSeconds,
          pauseLog: (patch.pauseLog ?? s.pauseLog) as PauseInterval[],
          notes: patch.notes !== undefined ? patch.notes : s.notes,
        };
        sessions.set(sessionId, updated);
        return hydrateSession(updated);
      },
      async deleteSession(userId, sessionId) {
        const s = sessions.get(sessionId);
        if (!s || s.userId !== userId) return false;
        sessions.delete(sessionId);
        return true;
      },
    },

    goals: {
      async listGoals(userId) {
        return Array.from(goals.values())
          .filter((g) => g.userId === userId)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      },
      async findGoalById(userId, goalId) {
        const g = goals.get(goalId);
        return g && g.userId === userId ? g : null;
      },
      async createGoal(userId, input: CreateGoalInput) {
        const subj = input.subjectId ? subjects.get(input.subjectId) : undefined;
        const record: StoredGoalRecord = {
          id: `goal_${crypto.randomUUID()}`,
          userId,
          subjectId: input.subjectId ?? null,
          subjectName: subj?.name ?? null,
          subjectColor: subj?.color ?? null,
          title: input.title.trim(),
          periodType: input.periodType,
          metricType: input.metricType,
          targetValue: input.targetValue,
          currentValue: 0,
          startsAt: input.startsAtIso ? new Date(input.startsAtIso) : new Date(),
          endsAt: input.endsAtIso ? new Date(input.endsAtIso) : null,
          isCompleted: false,
          createdAt: new Date(),
        };
        goals.set(record.id, record);
        return record;
      },
      async updateGoal(userId, goalId, input: UpdateGoalInput) {
        const g = goals.get(goalId);
        if (!g || g.userId !== userId) return null;
        const updated: StoredGoalRecord = {
          ...g,
          title: input.title !== undefined ? input.title.trim() : g.title,
          targetValue: input.targetValue ?? g.targetValue,
          currentValue: input.currentValue ?? g.currentValue,
          isCompleted: input.isCompleted ?? g.isCompleted,
          endsAt:
            input.endsAtIso === undefined
              ? g.endsAt
              : input.endsAtIso
                ? new Date(input.endsAtIso)
                : null,
        };
        goals.set(goalId, updated);
        return updated;
      },
      async deleteGoal(userId, goalId) {
        const g = goals.get(goalId);
        if (!g || g.userId !== userId) return false;
        goals.delete(goalId);
        return true;
      },
    },

    onboarding: {
      async saveCompletedOnboarding(userId, payload: OnboardingPayload) {
        const user = users.get(userId);
        if (!user) return;
        user.name = payload.studentName.trim();
        user.onboardingCompletedAt = new Date();
        user.preferences = {
          objective: payload.objective,
          theme: payload.routine.theme,
          glassQuality: payload.routine.glassQuality,
          reducedMotion: false,
          timezone: payload.routine.timezone,
          dailyHoursTarget: payload.goals.dailyHoursTarget,
          weeklyHoursTarget: payload.goals.weeklyHoursTarget,
          availableWeekdays: payload.goals.availableWeekdays,
          preferredPeriod: payload.routine.preferredPeriod,
          timerMode: payload.routine.timerMode,
          pomodoroFocusMinutes: payload.routine.pomodoroFocusMinutes,
          pomodoroBreakMinutes: payload.routine.pomodoroBreakMinutes,
          reviewIntervalsDays: payload.routine.reviewIntervalsDays,
        };

        for (const sub of payload.subjects) {
          const exists = Array.from(subjects.values()).find(
            (s) => s.userId === userId && s.name.toLowerCase() === sub.name.trim().toLowerCase(),
          );
          if (!exists) {
            const id = `subj_${crypto.randomUUID()}`;
            subjects.set(id, {
              id,
              userId,
              name: sub.name.trim(),
              color: sub.color,
              icon: sub.icon,
              priority: sub.priority,
              weight: sub.weight,
              isArchived: false,
              createdAt: new Date(),
            });
          }
        }

        if (payload.exam.hasExamDate && payload.exam.examDateIso) {
          const id = `exam_${crypto.randomUUID()}`;
          exams.set(id, {
            id,
            userId,
            title: payload.exam.examTitle || 'Prova Principal',
            institution: payload.exam.institution || null,
            targetDate: new Date(payload.exam.examDateIso),
          });
        }

        const hasDailyGoal = Array.from(goals.values()).some(
          (g) => g.userId === userId && g.periodType === 'DAILY' && g.metricType === 'NET_HOURS',
        );
        if (!hasDailyGoal) {
          const gid = `goal_${crypto.randomUUID()}`;
          goals.set(gid, {
            id: gid,
            userId,
            subjectId: null,
            subjectName: null,
            subjectColor: null,
            title: 'Meta diária de horas líquidas',
            periodType: 'DAILY',
            metricType: 'NET_HOURS',
            targetValue: payload.goals.dailyHoursTarget,
            currentValue: 0,
            startsAt: new Date(),
            endsAt: null,
            isCompleted: false,
            createdAt: new Date(),
          });
        }

        const hasWeeklyGoal = Array.from(goals.values()).some(
          (g) => g.userId === userId && g.periodType === 'WEEKLY' && g.metricType === 'NET_HOURS',
        );
        if (!hasWeeklyGoal) {
          const gid = `goal_${crypto.randomUUID()}`;
          goals.set(gid, {
            id: gid,
            userId,
            subjectId: null,
            subjectName: null,
            subjectColor: null,
            title: 'Meta semanal de horas líquidas',
            periodType: 'WEEKLY',
            metricType: 'NET_HOURS',
            targetValue: payload.goals.weeklyHoursTarget,
            currentValue: 0,
            startsAt: new Date(),
            endsAt: null,
            isCompleted: false,
            createdAt: new Date(),
          });
        }
      },
    },

    dashboard: {
      async getPrimaryExam(userId) {
        const list = Array.from(exams.values())
          .filter((e) => e.userId === userId)
          .sort((a, b) => a.targetDate.getTime() - b.targetDate.getTime());
        return list[0] ?? null;
      },
      async listQuestionAggregates() {
        return [];
      },
      async listPendingReviews() {
        return [];
      },
    },
  };
}
