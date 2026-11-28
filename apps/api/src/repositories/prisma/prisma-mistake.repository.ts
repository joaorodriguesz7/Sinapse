import type { PrismaClient } from '@prisma/client';
import type { MistakeRepository, StoredMistakeNoteRecord } from '../contracts.js';

function mapMistakeNote(raw: {
  id: string;
  userId: string;
  subjectId: string;
  topicId: string | null;
  questionLogId: string | null;
  title: string;
  errorReason: string;
  correction: string;
  isResolved: boolean;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  subject: { name: string; color: string };
  topic: { title: string } | null;
}): StoredMistakeNoteRecord {
  return {
    id: raw.id,
    userId: raw.userId,
    subjectId: raw.subjectId,
    subjectName: raw.subject.name,
    subjectColor: raw.subject.color,
    topicId: raw.topicId,
    topicTitle: raw.topic?.title ?? null,
    questionLogId: raw.questionLogId,
    title: raw.title,
    errorReason: raw.errorReason,
    correction: raw.correction,
    isResolved: raw.isResolved,
    resolvedAt: raw.resolvedAt,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

const includeRelations = {
  subject: { select: { name: true, color: true } },
  topic: { select: { title: true } },
};

export function createPrismaMistakeRepository(prisma: PrismaClient): MistakeRepository {
  return {
    async listMistakeNotes(userId, filters) {
      const rows = await prisma.mistakeNote.findMany({
        where: {
          userId,
          ...(filters?.subjectId ? { subjectId: filters.subjectId } : {}),
          ...(filters?.isResolved !== undefined ? { isResolved: filters.isResolved } : {}),
        },
        orderBy: [{ isResolved: 'asc' }, { updatedAt: 'desc' }],
        include: includeRelations,
      });
      return rows.map(mapMistakeNote);
    },

    async findMistakeNoteById(userId, noteId) {
      const row = await prisma.mistakeNote.findFirst({
        where: { id: noteId, userId },
        include: includeRelations,
      });
      return row ? mapMistakeNote(row) : null;
    },

    async createMistakeNote(userId, input) {
      const row = await prisma.mistakeNote.create({
        data: {
          userId,
          subjectId: input.subjectId,
          topicId: input.topicId ?? null,
          questionLogId: input.questionLogId ?? null,
          title: input.title.trim(),
          errorReason: input.errorReason.trim(),
          correction: input.correction.trim(),
        },
        include: includeRelations,
      });
      return mapMistakeNote(row);
    },

    async updateMistakeNote(userId, noteId, input) {
      const existing = await prisma.mistakeNote.findFirst({
        where: { id: noteId, userId },
        select: { id: true, isResolved: true, resolvedAt: true },
      });
      if (!existing) return null;

      let resolvedAt = existing.resolvedAt;
      if (input.isResolved === true && !existing.isResolved) {
        resolvedAt = new Date();
      } else if (input.isResolved === false) {
        resolvedAt = null;
      }

      const row = await prisma.mistakeNote.update({
        where: { id: noteId },
        data: {
          ...(input.title !== undefined ? { title: input.title.trim() } : {}),
          ...(input.errorReason !== undefined ? { errorReason: input.errorReason.trim() } : {}),
          ...(input.correction !== undefined ? { correction: input.correction.trim() } : {}),
          ...(input.isResolved !== undefined ? { isResolved: input.isResolved, resolvedAt } : {}),
        },
        include: includeRelations,
      });
      return mapMistakeNote(row);
    },

    async deleteMistakeNote(userId, noteId) {
      const res = await prisma.mistakeNote.deleteMany({
        where: { id: noteId, userId },
      });
      return res.count > 0;
    },
  };
}
