import type { PrismaClient } from '@prisma/client';
import type { QuestionRepository, StoredQuestionLogRecord } from '../contracts.js';

function mapQuestionLog(raw: {
  id: string;
  userId: string;
  subjectId: string;
  topicId: string | null;
  examBoard: string | null;
  format: StoredQuestionLogRecord['format'];
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  penaltyPerWrong: number;
  netScore: number;
  durationSeconds: number;
  solvedAt: Date;
  notes: string | null;
  subject: { name: string; color: string };
  topic: { title: string } | null;
}): StoredQuestionLogRecord {
  return {
    id: raw.id,
    userId: raw.userId,
    subjectId: raw.subjectId,
    subjectName: raw.subject.name,
    subjectColor: raw.subject.color,
    topicId: raw.topicId,
    topicTitle: raw.topic?.title ?? null,
    examBoard: raw.examBoard,
    format: raw.format,
    totalQuestions: raw.totalQuestions,
    correctCount: raw.correctCount,
    wrongCount: raw.wrongCount,
    blankCount: raw.blankCount,
    penaltyPerWrong: raw.penaltyPerWrong,
    netScore: raw.netScore,
    durationSeconds: raw.durationSeconds,
    solvedAt: raw.solvedAt,
    notes: raw.notes,
  };
}

const includeRelations = {
  subject: { select: { name: true, color: true } },
  topic: { select: { title: true } },
};

export function createPrismaQuestionRepository(prisma: PrismaClient): QuestionRepository {
  return {
    async listQuestionLogs(userId, filters) {
      const rows = await prisma.questionLog.findMany({
        where: {
          userId,
          ...(filters?.subjectId ? { subjectId: filters.subjectId } : {}),
          ...(filters?.examBoard
            ? { examBoard: { equals: filters.examBoard, mode: 'insensitive' } }
            : {}),
        },
        orderBy: { solvedAt: 'desc' },
        include: includeRelations,
      });
      return rows.map(mapQuestionLog);
    },

    async findQuestionLogById(userId, logId) {
      const row = await prisma.questionLog.findFirst({
        where: { id: logId, userId },
        include: includeRelations,
      });
      return row ? mapQuestionLog(row) : null;
    },

    async createQuestionLog(userId, input) {
      const row = await prisma.questionLog.create({
        data: {
          userId,
          subjectId: input.subjectId,
          topicId: input.topicId ?? null,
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
        },
        include: includeRelations,
      });
      return mapQuestionLog(row);
    },

    async deleteQuestionLog(userId, logId) {
      const res = await prisma.questionLog.deleteMany({
        where: { id: logId, userId },
      });
      return res.count > 0;
    },
  };
}
