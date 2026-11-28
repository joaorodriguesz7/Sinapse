import type { PrismaClient } from '@prisma/client';
import type { GoalRepository, StoredGoalRecord } from '../contracts.js';

function mapGoal(raw: {
  id: string;
  userId: string;
  subjectId: string | null;
  title: string;
  periodType: StoredGoalRecord['periodType'];
  metricType: StoredGoalRecord['metricType'];
  targetValue: number;
  currentValue: number;
  startsAt: Date;
  endsAt: Date | null;
  isCompleted: boolean;
  createdAt: Date;
  subject: { name: string; color: string } | null;
}): StoredGoalRecord {
  return {
    id: raw.id,
    userId: raw.userId,
    subjectId: raw.subjectId,
    subjectName: raw.subject?.name ?? null,
    subjectColor: raw.subject?.color ?? null,
    title: raw.title,
    periodType: raw.periodType,
    metricType: raw.metricType,
    targetValue: raw.targetValue,
    currentValue: raw.currentValue,
    startsAt: raw.startsAt,
    endsAt: raw.endsAt,
    isCompleted: raw.isCompleted,
    createdAt: raw.createdAt,
  };
}

export function createPrismaGoalRepository(prisma: PrismaClient): GoalRepository {
  return {
    async listGoals(userId) {
      const rows = await prisma.studyGoal.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: { subject: { select: { name: true, color: true } } },
      });
      return rows.map(mapGoal);
    },

    async findGoalById(userId, goalId) {
      const row = await prisma.studyGoal.findFirst({
        where: { id: goalId, userId },
        include: { subject: { select: { name: true, color: true } } },
      });
      return row ? mapGoal(row) : null;
    },

    async createGoal(userId, input) {
      const row = await prisma.studyGoal.create({
        data: {
          userId,
          subjectId: input.subjectId ?? null,
          title: input.title.trim(),
          periodType: input.periodType,
          metricType: input.metricType,
          targetValue: input.targetValue,
          startsAt: input.startsAtIso ? new Date(input.startsAtIso) : new Date(),
          endsAt: input.endsAtIso ? new Date(input.endsAtIso) : null,
        },
        include: { subject: { select: { name: true, color: true } } },
      });
      return mapGoal(row);
    },

    async updateGoal(userId, goalId, input) {
      const existing = await prisma.studyGoal.findFirst({
        where: { id: goalId, userId },
      });
      if (!existing) return null;

      const row = await prisma.studyGoal.update({
        where: { id: goalId },
        data: {
          title: input.title !== undefined ? input.title.trim() : undefined,
          targetValue: input.targetValue,
          currentValue: input.currentValue,
          isCompleted: input.isCompleted,
          endsAt:
            input.endsAtIso === undefined
              ? undefined
              : input.endsAtIso
                ? new Date(input.endsAtIso)
                : null,
        },
        include: { subject: { select: { name: true, color: true } } },
      });
      return mapGoal(row);
    },

    async deleteGoal(userId, goalId) {
      const res = await prisma.studyGoal.deleteMany({
        where: { id: goalId, userId },
      });
      return res.count > 0;
    },
  };
}
