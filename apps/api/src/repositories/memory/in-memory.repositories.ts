import crypto from 'node:crypto';
import {
  DEFAULT_REVIEW_INTERVALS_DAYS,
  type AuthUser,
  type CreateGoalInput,
  type CreateSubjectInput,
  type CreateTopicInput,
  type OnboardingPayload,
  type PauseInterval,
  type SessionStatus,
  type StudyTimerMode,
  type StudyType,
  type TopicItem,
  type UpdateGoalInput,
  type UpdateSubjectInput,
  type UpdateTopicInput,
} from '@sinapse/shared';
import type {
  AppRepositories,
  StoredCalendarEventRecord,
  StoredExamRecord,
  StoredGoalRecord,
  StoredMistakeNoteRecord,
  StoredQuestionLogRecord,
  StoredRefreshTokenRecord,
  StoredReviewDetailRecord,
  StoredStudyCycleRecord,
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
  const calendarEvents = new Map<string, StoredCalendarEventRecord>();
  const studyCycles = new Map<string, StoredStudyCycleRecord>();
  const reviews = new Map<string, StoredReviewDetailRecord>();
  const questionLogs = new Map<string, StoredQuestionLogRecord>();
  const mistakeNotes = new Map<string, StoredMistakeNoteRecord>();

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
      async listQuestionAggregates(userId) {
        return Array.from(questionLogs.values())
          .filter((q) => q.userId === userId)
          .map((q) => ({
            subjectId: q.subjectId,
            totalQuestions: q.totalQuestions,
            correctCount: q.correctCount,
            solvedAt: q.solvedAt,
          }));
      },
      async listPendingReviews(userId, limit) {
        return Array.from(reviews.values())
          .filter((r) => r.userId === userId && r.status === 'PENDING')
          .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime())
          .slice(0, limit)
          .map((r) => ({
            id: r.id,
            subjectName: r.subjectName,
            subjectColor: r.subjectColor,
            topicTitle: r.topicTitle ?? 'Revisão geral',
            intervalDays: r.intervalDays,
            dueAt: r.dueAt,
            status: r.status,
          }));
      },
    },

    calendar: {
      async listEvents(userId, filters) {
        return Array.from(calendarEvents.values())
          .filter((ev) => {
            if (ev.userId !== userId) return false;
            if (filters.eventType && ev.eventType !== filters.eventType) return false;
            if (filters.from && ev.startsAt < filters.from) return false;
            if (filters.to && ev.startsAt > filters.to) return false;
            return true;
          })
          .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
      },
      async findEventById(userId, eventId) {
        const ev = calendarEvents.get(eventId);
        return ev && ev.userId === userId ? ev : null;
      },
      async createEvent(userId, input) {
        const subj = input.subjectId ? subjects.get(input.subjectId) : undefined;
        const topic = input.topicId ? topics.get(input.topicId) : undefined;
        const record: StoredCalendarEventRecord = {
          id: `cal_${crypto.randomUUID()}`,
          userId,
          subjectId: input.subjectId ?? null,
          subjectName: subj?.name ?? null,
          subjectColor: subj?.color ?? null,
          topicId: input.topicId ?? null,
          topicTitle: topic?.title ?? null,
          title: input.title.trim(),
          description: input.description ?? null,
          eventType: input.eventType,
          startsAt: new Date(input.startsAt),
          endsAt: new Date(input.endsAt),
          isAllDay: input.isAllDay,
          rrule: input.rrule ?? null,
          reminderMinutes: input.reminderMinutes ?? null,
          isCompleted: false,
          externalProvider: null,
          externalEventId: null,
          externalEtag: null,
        };
        calendarEvents.set(record.id, record);
        return record;
      },
      async updateEvent(userId, eventId, input) {
        const existing = calendarEvents.get(eventId);
        if (!existing || existing.userId !== userId) return null;
        const subj =
          input.subjectId !== undefined
            ? input.subjectId
              ? subjects.get(input.subjectId)
              : undefined
            : existing.subjectId
              ? subjects.get(existing.subjectId)
              : undefined;
        const topic =
          input.topicId !== undefined
            ? input.topicId
              ? topics.get(input.topicId)
              : undefined
            : existing.topicId
              ? topics.get(existing.topicId)
              : undefined;
        const updated: StoredCalendarEventRecord = {
          ...existing,
          subjectId: input.subjectId !== undefined ? input.subjectId : existing.subjectId,
          subjectName: subj?.name ?? null,
          subjectColor: subj?.color ?? null,
          topicId: input.topicId !== undefined ? input.topicId : existing.topicId,
          topicTitle: topic?.title ?? null,
          title: input.title !== undefined ? input.title.trim() : existing.title,
          description: input.description !== undefined ? input.description : existing.description,
          eventType: input.eventType ?? existing.eventType,
          startsAt: input.startsAt ? new Date(input.startsAt) : existing.startsAt,
          endsAt: input.endsAt ? new Date(input.endsAt) : existing.endsAt,
          isAllDay: input.isAllDay ?? existing.isAllDay,
          rrule: input.rrule !== undefined ? input.rrule : existing.rrule,
          reminderMinutes:
            input.reminderMinutes !== undefined ? input.reminderMinutes : existing.reminderMinutes,
          isCompleted: input.isCompleted ?? existing.isCompleted,
        };
        calendarEvents.set(eventId, updated);
        return updated;
      },
      async deleteEvent(userId, eventId) {
        const existing = calendarEvents.get(eventId);
        if (!existing || existing.userId !== userId) return false;
        calendarEvents.delete(eventId);
        return true;
      },
    },

    cycles: {
      async listCycles(userId) {
        return Array.from(studyCycles.values())
          .filter((c) => c.userId === userId)
          .sort((a, b) => Number(b.isActive) - Number(a.isActive) || b.updatedAt.getTime() - a.updatedAt.getTime());
      },
      async findCycleById(userId, cycleId) {
        const c = studyCycles.get(cycleId);
        return c && c.userId === userId ? c : null;
      },
      async createCycle(userId, input) {
        for (const existing of studyCycles.values()) {
          if (existing.userId === userId && existing.isActive) {
            studyCycles.set(existing.id, { ...existing, isActive: false });
          }
        }
        const cycleId = `cyc_${crypto.randomUUID()}`;
        const now = new Date();
        const record: StoredStudyCycleRecord = {
          id: cycleId,
          userId,
          name: input.name.trim(),
          isActive: true,
          weeklyHoursTarget: input.weeklyHoursTarget,
          currentItemIndex: 0,
          createdAt: now,
          updatedAt: now,
          items: input.items.map((item, idx) => {
            const subj = subjects.get(item.subjectId);
            return {
              id: `cyci_${crypto.randomUUID()}`,
              cycleId,
              subjectId: item.subjectId,
              subjectName: subj?.name ?? 'Disciplina',
              subjectColor: subj?.color ?? '#B8A6FF',
              orderIndex: idx,
              plannedMinutes: input.computedMinutes[idx] ?? item.plannedMinutes ?? 60,
              completedCycles: 0,
              weight: item.weight,
              priority: item.priority,
            };
          }),
        };
        studyCycles.set(cycleId, record);
        return record;
      },
      async updateCycle(userId, cycleId, input) {
        const existing = studyCycles.get(cycleId);
        if (!existing || existing.userId !== userId) return null;
        if (input.isActive === true) {
          for (const other of studyCycles.values()) {
            if (other.userId === userId && other.id !== cycleId && other.isActive) {
              studyCycles.set(other.id, { ...other, isActive: false });
            }
          }
        }
        const items = input.items
          ? input.items.map((item, idx) => {
              const subj = subjects.get(item.subjectId);
              return {
                id: `cyci_${crypto.randomUUID()}`,
                cycleId,
                subjectId: item.subjectId,
                subjectName: subj?.name ?? 'Disciplina',
                subjectColor: subj?.color ?? '#B8A6FF',
                orderIndex: idx,
                plannedMinutes: input.computedMinutes?.[idx] ?? item.plannedMinutes ?? 60,
                completedCycles: 0,
                weight: item.weight,
                priority: item.priority,
              };
            })
          : existing.items;
        const updated: StoredStudyCycleRecord = {
          ...existing,
          name: input.name !== undefined ? input.name.trim() : existing.name,
          isActive: input.isActive ?? existing.isActive,
          weeklyHoursTarget: input.weeklyHoursTarget ?? existing.weeklyHoursTarget,
          currentItemIndex: input.currentItemIndex ?? existing.currentItemIndex,
          items,
          updatedAt: new Date(),
        };
        studyCycles.set(cycleId, updated);
        return updated;
      },
      async advanceCycle(userId, cycleId, targetIndex) {
        const existing = studyCycles.get(cycleId);
        if (!existing || existing.userId !== userId || existing.items.length === 0) return null;
        const nextIndex =
          targetIndex !== undefined
            ? Math.max(0, Math.min(existing.items.length - 1, targetIndex))
            : (existing.currentItemIndex + 1) % existing.items.length;
        const items = existing.items.map((item, idx) =>
          targetIndex === undefined && idx === existing.currentItemIndex % existing.items.length
            ? { ...item, completedCycles: item.completedCycles + 1 }
            : item,
        );
        const updated: StoredStudyCycleRecord = {
          ...existing,
          currentItemIndex: nextIndex,
          items,
          updatedAt: new Date(),
        };
        studyCycles.set(cycleId, updated);
        return updated;
      },
      async deleteCycle(userId, cycleId) {
        const existing = studyCycles.get(cycleId);
        if (!existing || existing.userId !== userId) return false;
        studyCycles.delete(cycleId);
        return true;
      },
    },

    reviews: {
      async listReviews(userId, filters) {
        return Array.from(reviews.values())
          .filter((r) => {
            if (r.userId !== userId) return false;
            if (filters.status && r.status !== filters.status) return false;
            if (filters.subjectId && r.subjectId !== filters.subjectId) return false;
            return true;
          })
          .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime());
      },
      async findReviewById(userId, reviewId) {
        const r = reviews.get(reviewId);
        return r && r.userId === userId ? r : null;
      },
      async listPendingByTopic(userId, topicId) {
        return Array.from(reviews.values()).filter(
          (r) => r.userId === userId && r.topicId === topicId && r.status === 'PENDING',
        );
      },
      async createReview(userId, input) {
        const subj = subjects.get(input.subjectId);
        const topic = input.topicId ? topics.get(input.topicId) : undefined;
        const dueAt = input.dueAt
          ? new Date(input.dueAt)
          : new Date(Date.now() + input.intervalDays * 24 * 60 * 60 * 1000);
        const record: StoredReviewDetailRecord = {
          id: `rev_${crypto.randomUUID()}`,
          userId,
          subjectId: input.subjectId,
          subjectName: subj?.name ?? 'Disciplina',
          subjectColor: subj?.color ?? '#B8A6FF',
          topicId: input.topicId ?? null,
          topicTitle: topic?.title ?? null,
          intervalDays: input.intervalDays,
          dueAt,
          completedAt: null,
          status: 'PENDING',
          difficulty: null,
          notes: input.notes ?? null,
        };
        reviews.set(record.id, record);
        return record;
      },
      async createManyReviews(userId, items) {
        const created: StoredReviewDetailRecord[] = [];
        for (const item of items) {
          const rec = await this.createReview(userId, item);
          created.push(rec);
        }
        return created;
      },
      async completeReview(userId, reviewId, input) {
        const existing = reviews.get(reviewId);
        if (!existing || existing.userId !== userId) return null;
        const updated: StoredReviewDetailRecord = {
          ...existing,
          status: 'COMPLETED',
          completedAt: new Date(),
          difficulty: input.difficulty,
          notes: input.notes !== undefined ? input.notes : existing.notes,
        };
        reviews.set(reviewId, updated);
        return updated;
      },
      async skipReview(userId, reviewId) {
        const existing = reviews.get(reviewId);
        if (!existing || existing.userId !== userId) return null;
        const updated: StoredReviewDetailRecord = { ...existing, status: 'SKIPPED' };
        reviews.set(reviewId, updated);
        return updated;
      },
      async rescheduleReview(userId, reviewId, dueAt) {
        const existing = reviews.get(reviewId);
        if (!existing || existing.userId !== userId) return null;
        const updated: StoredReviewDetailRecord = {
          ...existing,
          dueAt,
          status: 'PENDING',
          completedAt: null,
        };
        reviews.set(reviewId, updated);
        return updated;
      },
      async deleteReview(userId, reviewId) {
        const existing = reviews.get(reviewId);
        if (!existing || existing.userId !== userId) return false;
        reviews.delete(reviewId);
        return true;
      },
      async getReviewIntervals(userId) {
        return users.get(userId)?.preferences.reviewIntervalsDays ?? [...DEFAULT_REVIEW_INTERVALS_DAYS];
      },
      async updateReviewIntervals(userId, intervalsDays) {
        const sorted = Array.from(new Set(intervalsDays)).sort((a, b) => a - b);
        const user = users.get(userId);
        if (user) {
          user.preferences.reviewIntervalsDays = sorted;
        }
        return sorted;
      },
    },

    questions: {
      async listQuestionLogs(userId, filters) {
        return Array.from(questionLogs.values())
          .filter((q) => {
            if (q.userId !== userId) return false;
            if (filters?.subjectId && q.subjectId !== filters.subjectId) return false;
            if (
              filters?.examBoard &&
              (q.examBoard ?? '').toLowerCase() !== filters.examBoard.toLowerCase()
            ) {
              return false;
            }
            return true;
          })
          .sort((a, b) => b.solvedAt.getTime() - a.solvedAt.getTime());
      },
      async findQuestionLogById(userId, logId) {
        const q = questionLogs.get(logId);
        return q && q.userId === userId ? q : null;
      },
      async createQuestionLog(userId, input) {
        const subj = subjects.get(input.subjectId);
        const topic = input.topicId ? topics.get(input.topicId) : undefined;
        const record: StoredQuestionLogRecord = {
          id: `qlog_${crypto.randomUUID()}`,
          userId,
          subjectId: input.subjectId,
          subjectName: subj?.name ?? 'Disciplina',
          subjectColor: subj?.color ?? '#B8A6FF',
          topicId: input.topicId ?? null,
          topicTitle: topic?.title ?? null,
          examBoard: input.examBoard?.trim() || null,
          format: input.format,
          totalQuestions: input.totalQuestions,
          correctCount: input.correctCount,
          wrongCount: input.wrongCount,
          blankCount: input.blankCount,
          penaltyPerWrong: input.penaltyPerWrong,
          netScore: input.netScore,
          durationSeconds: Math.max(0, input.durationMinutes * 60),
          solvedAt: input.solvedAt ? new Date(input.solvedAt) : new Date(),
          notes: input.notes ?? null,
        };
        questionLogs.set(record.id, record);
        return record;
      },
      async deleteQuestionLog(userId, logId) {
        const q = questionLogs.get(logId);
        if (!q || q.userId !== userId) return false;
        questionLogs.delete(logId);
        return true;
      },
    },

    mistakes: {
      async listMistakeNotes(userId, filters) {
        return Array.from(mistakeNotes.values())
          .filter((m) => {
            if (m.userId !== userId) return false;
            if (filters?.subjectId && m.subjectId !== filters.subjectId) return false;
            if (filters?.isResolved !== undefined && m.isResolved !== filters.isResolved) return false;
            return true;
          })
          .sort((a, b) => Number(a.isResolved) - Number(b.isResolved) || b.updatedAt.getTime() - a.updatedAt.getTime());
      },
      async findMistakeNoteById(userId, noteId) {
        const m = mistakeNotes.get(noteId);
        return m && m.userId === userId ? m : null;
      },
      async createMistakeNote(userId, input) {
        const subj = subjects.get(input.subjectId);
        const topic = input.topicId ? topics.get(input.topicId) : undefined;
        const now = new Date();
        const record: StoredMistakeNoteRecord = {
          id: `mst_${crypto.randomUUID()}`,
          userId,
          subjectId: input.subjectId,
          subjectName: subj?.name ?? 'Disciplina',
          subjectColor: subj?.color ?? '#B8A6FF',
          topicId: input.topicId ?? null,
          topicTitle: topic?.title ?? null,
          questionLogId: input.questionLogId ?? null,
          title: input.title.trim(),
          errorReason: input.errorReason.trim(),
          correction: input.correction.trim(),
          isResolved: false,
          resolvedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        mistakeNotes.set(record.id, record);
        return record;
      },
      async updateMistakeNote(userId, noteId, input) {
        const existing = mistakeNotes.get(noteId);
        if (!existing || existing.userId !== userId) return null;
        let resolvedAt = existing.resolvedAt;
        if (input.isResolved === true && !existing.isResolved) resolvedAt = new Date();
        else if (input.isResolved === false) resolvedAt = null;
        const updated: StoredMistakeNoteRecord = {
          ...existing,
          title: input.title !== undefined ? input.title.trim() : existing.title,
          errorReason: input.errorReason !== undefined ? input.errorReason.trim() : existing.errorReason,
          correction: input.correction !== undefined ? input.correction.trim() : existing.correction,
          isResolved: input.isResolved ?? existing.isResolved,
          resolvedAt,
          updatedAt: new Date(),
        };
        mistakeNotes.set(noteId, updated);
        return updated;
      },
      async deleteMistakeNote(userId, noteId) {
        const existing = mistakeNotes.get(noteId);
        if (!existing || existing.userId !== userId) return false;
        mistakeNotes.delete(noteId);
        return true;
      },
    },
  };
}
