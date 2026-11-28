import type { PrismaClient } from '@prisma/client';
import { DEFAULT_REVIEW_INTERVALS_DAYS } from '@sinapse/shared';
import type { ReviewRepository, StoredReviewDetailRecord } from '../contracts.js';

function mapReview(raw: {
  id: string;
  userId: string;
  subjectId: string;
  topicId: string | null;
  intervalDays: number;
  dueAt: Date;
  completedAt: Date | null;
  status: StoredReviewDetailRecord['status'];
  difficulty: number | null;
  notes: string | null;
  subject: { name: string; color: string };
  topic: { title: string } | null;
}): StoredReviewDetailRecord {
  return {
    id: raw.id,
    userId: raw.userId,
    subjectId: raw.subjectId,
    subjectName: raw.subject.name,
    subjectColor: raw.subject.color,
    topicId: raw.topicId,
    topicTitle: raw.topic?.title ?? null,
    intervalDays: raw.intervalDays,
    dueAt: raw.dueAt,
    completedAt: raw.completedAt,
    status: raw.status,
    difficulty: raw.difficulty,
    notes: raw.notes,
  };
}

const includeRelations = {
  subject: { select: { name: true, color: true } },
  topic: { select: { title: true } },
};

export function createPrismaReviewRepository(prisma: PrismaClient): ReviewRepository {
  return {
    async listReviews(userId, filters) {
      const rows = await prisma.review.findMany({
        where: {
          userId,
          ...(filters.status ? { status: filters.status } : {}),
          ...(filters.subjectId ? { subjectId: filters.subjectId } : {}),
        },
        orderBy: [{ status: 'asc' }, { dueAt: 'asc' }],
        include: includeRelations,
      });
      return rows.map(mapReview);
    },

    async findReviewById(userId, reviewId) {
      const row = await prisma.review.findFirst({
        where: { id: reviewId, userId },
        include: includeRelations,
      });
      return row ? mapReview(row) : null;
    },

    async listPendingByTopic(userId, topicId) {
      const rows = await prisma.review.findMany({
        where: { userId, topicId, status: 'PENDING' },
        include: includeRelations,
      });
      return rows.map(mapReview);
    },

    async createReview(userId, input) {
      const dueAt = input.dueAt
        ? new Date(input.dueAt)
        : new Date(Date.now() + input.intervalDays * 24 * 60 * 60 * 1000);
      const row = await prisma.review.create({
        data: {
          userId,
          subjectId: input.subjectId,
          topicId: input.topicId ?? null,
          intervalDays: input.intervalDays,
          dueAt,
          notes: input.notes ?? null,
        },
        include: includeRelations,
      });
      return mapReview(row);
    },

    async createManyReviews(userId, items) {
      const created: StoredReviewDetailRecord[] = [];
      for (const item of items) {
        const dueAt = item.dueAt
          ? new Date(item.dueAt)
          : new Date(Date.now() + item.intervalDays * 24 * 60 * 60 * 1000);
        const row = await prisma.review.create({
          data: {
            userId,
            subjectId: item.subjectId,
            topicId: item.topicId ?? null,
            intervalDays: item.intervalDays,
            dueAt,
            notes: item.notes ?? null,
          },
          include: includeRelations,
        });
        created.push(mapReview(row));
      }
      return created;
    },

    async completeReview(userId, reviewId, input) {
      const existing = await prisma.review.findFirst({
        where: { id: reviewId, userId },
        select: { id: true, notes: true },
      });
      if (!existing) return null;

      const row = await prisma.review.update({
        where: { id: reviewId },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          difficulty: input.difficulty,
          notes: input.notes !== undefined ? input.notes : existing.notes,
        },
        include: includeRelations,
      });
      return mapReview(row);
    },

    async skipReview(userId, reviewId) {
      const existing = await prisma.review.findFirst({
        where: { id: reviewId, userId },
        select: { id: true },
      });
      if (!existing) return null;

      const row = await prisma.review.update({
        where: { id: reviewId },
        data: { status: 'SKIPPED' },
        include: includeRelations,
      });
      return mapReview(row);
    },

    async rescheduleReview(userId, reviewId, dueAt) {
      const existing = await prisma.review.findFirst({
        where: { id: reviewId, userId },
        select: { id: true },
      });
      if (!existing) return null;

      const row = await prisma.review.update({
        where: { id: reviewId },
        data: { dueAt, status: 'PENDING', completedAt: null },
        include: includeRelations,
      });
      return mapReview(row);
    },

    async deleteReview(userId, reviewId) {
      const res = await prisma.review.deleteMany({
        where: { id: reviewId, userId },
      });
      return res.count > 0;
    },

    async getReviewIntervals(userId) {
      const prefs = await prisma.userPreferences.findUnique({
        where: { userId },
        select: { reviewIntervalsDays: true },
      });
      return prefs?.reviewIntervalsDays?.length
        ? prefs.reviewIntervalsDays
        : [...DEFAULT_REVIEW_INTERVALS_DAYS];
    },

    async updateReviewIntervals(userId, intervalsDays) {
      const sorted = Array.from(new Set(intervalsDays)).sort((a, b) => a - b);
      const updated = await prisma.userPreferences.upsert({
        where: { userId },
        update: { reviewIntervalsDays: sorted },
        create: { userId, reviewIntervalsDays: sorted },
        select: { reviewIntervalsDays: true },
      });
      return updated.reviewIntervalsDays;
    },
  };
}
