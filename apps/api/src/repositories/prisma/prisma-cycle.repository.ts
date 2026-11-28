import type { PrismaClient } from '@prisma/client';
import type { StoredStudyCycleRecord, StudyCycleRepository } from '../contracts.js';

function mapCycle(raw: {
  id: string;
  userId: string;
  name: string;
  isActive: boolean;
  weeklyHoursTarget: number;
  currentItemIndex: number;
  createdAt: Date;
  updatedAt: Date;
  items: Array<{
    id: string;
    cycleId: string;
    subjectId: string;
    orderIndex: number;
    plannedMinutes: number;
    completedCycles: number;
    weight: number;
    priority: number;
    subject: { name: string; color: string };
  }>;
}): StoredStudyCycleRecord {
  return {
    id: raw.id,
    userId: raw.userId,
    name: raw.name,
    isActive: raw.isActive,
    weeklyHoursTarget: raw.weeklyHoursTarget,
    currentItemIndex: raw.currentItemIndex,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    items: [...raw.items]
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((item) => ({
        id: item.id,
        cycleId: item.cycleId,
        subjectId: item.subjectId,
        subjectName: item.subject.name,
        subjectColor: item.subject.color,
        orderIndex: item.orderIndex,
        plannedMinutes: item.plannedMinutes,
        completedCycles: item.completedCycles,
        weight: item.weight,
        priority: item.priority,
      })),
  };
}

const includeItems = {
  items: {
    orderBy: { orderIndex: 'asc' as const },
    include: { subject: { select: { name: true, color: true } } },
  },
};

export function createPrismaStudyCycleRepository(prisma: PrismaClient): StudyCycleRepository {
  return {
    async listCycles(userId) {
      const rows = await prisma.studyCycle.findMany({
        where: { userId },
        orderBy: [{ isActive: 'desc' }, { updatedAt: 'desc' }],
        include: includeItems,
      });
      return rows.map(mapCycle);
    },

    async findCycleById(userId, cycleId) {
      const row = await prisma.studyCycle.findFirst({
        where: { id: cycleId, userId },
        include: includeItems,
      });
      return row ? mapCycle(row) : null;
    },

    async createCycle(userId, input) {
      const row = await prisma.$transaction(async (tx) => {
        await tx.studyCycle.updateMany({
          where: { userId, isActive: true },
          data: { isActive: false },
        });
        return tx.studyCycle.create({
          data: {
            userId,
            name: input.name.trim(),
            weeklyHoursTarget: input.weeklyHoursTarget,
            isActive: true,
            currentItemIndex: 0,
            items: {
              create: input.items.map((item, idx) => ({
                subjectId: item.subjectId,
                orderIndex: idx,
                plannedMinutes: input.computedMinutes[idx] ?? item.plannedMinutes ?? 60,
                weight: item.weight,
                priority: item.priority,
              })),
            },
          },
          include: includeItems,
        });
      });
      return mapCycle(row);
    },

    async updateCycle(userId, cycleId, input) {
      const existing = await prisma.studyCycle.findFirst({
        where: { id: cycleId, userId },
        include: includeItems,
      });
      if (!existing) return null;

      const row = await prisma.$transaction(async (tx) => {
        if (input.isActive === true) {
          await tx.studyCycle.updateMany({
            where: { userId, id: { not: cycleId } },
            data: { isActive: false },
          });
        }
        if (input.items) {
          await tx.studyCycleItem.deleteMany({ where: { cycleId } });
          await tx.studyCycleItem.createMany({
            data: input.items.map((item, idx) => ({
              cycleId,
              subjectId: item.subjectId,
              orderIndex: idx,
              plannedMinutes: input.computedMinutes?.[idx] ?? item.plannedMinutes ?? 60,
              weight: item.weight,
              priority: item.priority,
            })),
          });
        }
        return tx.studyCycle.update({
          where: { id: cycleId },
          data: {
            ...(input.name !== undefined ? { name: input.name.trim() } : {}),
            ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
            ...(input.weeklyHoursTarget !== undefined
              ? { weeklyHoursTarget: input.weeklyHoursTarget }
              : {}),
            ...(input.currentItemIndex !== undefined
              ? { currentItemIndex: input.currentItemIndex }
              : {}),
          },
          include: includeItems,
        });
      });

      return mapCycle(row);
    },

    async advanceCycle(userId, cycleId, targetIndex) {
      const existing = await prisma.studyCycle.findFirst({
        where: { id: cycleId, userId },
        include: includeItems,
      });
      if (!existing || existing.items.length === 0) return null;

      const currentItem = existing.items[existing.currentItemIndex % existing.items.length]!;
      const nextIndex =
        targetIndex !== undefined
          ? Math.max(0, Math.min(existing.items.length - 1, targetIndex))
          : (existing.currentItemIndex + 1) % existing.items.length;

      const row = await prisma.$transaction(async (tx) => {
        if (targetIndex === undefined) {
          await tx.studyCycleItem.update({
            where: { id: currentItem.id },
            data: { completedCycles: { increment: 1 } },
          });
        }
        return tx.studyCycle.update({
          where: { id: cycleId },
          data: { currentItemIndex: nextIndex },
          include: includeItems,
        });
      });

      return mapCycle(row);
    },

    async deleteCycle(userId, cycleId) {
      const res = await prisma.studyCycle.deleteMany({
        where: { id: cycleId, userId },
      });
      return res.count > 0;
    },
  };
}
