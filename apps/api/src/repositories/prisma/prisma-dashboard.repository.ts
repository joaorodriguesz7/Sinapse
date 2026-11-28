import type { PrismaClient } from '@prisma/client';
import type { DashboardRepository } from '../contracts.js';

export function createPrismaDashboardRepository(prisma: PrismaClient): DashboardRepository {
  return {
    async getPrimaryExam(userId) {
      return prisma.exam.findFirst({
        where: { userId },
        orderBy: [{ isPrimary: 'desc' }, { targetDate: 'asc' }],
        select: {
          id: true,
          title: true,
          institution: true,
          targetDate: true,
        },
      });
    },

    async listQuestionAggregates(userId) {
      return prisma.questionLog.findMany({
        where: { userId },
        select: {
          subjectId: true,
          totalQuestions: true,
          correctCount: true,
          solvedAt: true,
        },
      });
    },

    async listPendingReviews(userId, limit) {
      const rows = await prisma.review.findMany({
        where: { userId, status: 'PENDING' },
        orderBy: { dueAt: 'asc' },
        take: limit,
        include: {
          subject: { select: { name: true, color: true } },
          topic: { select: { title: true } },
        },
      });

      return rows.map((r) => ({
        id: r.id,
        subjectName: r.subject.name,
        subjectColor: r.subject.color,
        topicTitle: r.topic?.title ?? 'Revisão geral da disciplina',
        intervalDays: r.intervalDays,
        dueAt: r.dueAt,
        status: r.status,
      }));
    },
  };
}
