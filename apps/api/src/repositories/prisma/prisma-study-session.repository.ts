import type { Prisma, PrismaClient } from '@prisma/client';
import type { PauseInterval } from '@sinapse/shared';
import type { StoredStudySessionRecord, StudySessionRepository } from '../contracts.js';

function parsePauseLog(raw: Prisma.JsonValue | null): PauseInterval[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is { pausedAtMs: number; resumedAtMs: number } =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as Record<string, unknown>).pausedAtMs === 'number' &&
        typeof (item as Record<string, unknown>).resumedAtMs === 'number',
    )
    .map((item) => ({
      pausedAtMs: item.pausedAtMs,
      resumedAtMs: item.resumedAtMs,
    }));
}

function mapSession(raw: {
  id: string;
  userId: string;
  subjectId: string;
  topicId: string | null;
  studyType: StoredStudySessionRecord['studyType'];
  mode: StoredStudySessionRecord['mode'];
  status: StoredStudySessionRecord['status'];
  startedAt: Date;
  endedAt: Date | null;
  pausedAt: Date | null;
  totalPausedSeconds: number;
  netDurationSeconds: number;
  pauseLog: Prisma.JsonValue | null;
  notes: string | null;
  isManual: boolean;
  subject: { name: string; color: string };
  topic: { title: string } | null;
}): StoredStudySessionRecord {
  return {
    id: raw.id,
    userId: raw.userId,
    subjectId: raw.subjectId,
    subjectName: raw.subject.name,
    subjectColor: raw.subject.color,
    topicId: raw.topicId,
    topicTitle: raw.topic?.title ?? null,
    studyType: raw.studyType,
    mode: raw.mode,
    status: raw.status,
    startedAt: raw.startedAt,
    endedAt: raw.endedAt,
    pausedAt: raw.pausedAt,
    totalPausedSeconds: raw.totalPausedSeconds,
    netDurationSeconds: raw.netDurationSeconds,
    pauseLog: parsePauseLog(raw.pauseLog),
    notes: raw.notes,
    isManual: raw.isManual,
  };
}

export function createPrismaStudySessionRepository(prisma: PrismaClient): StudySessionRepository {
  return {
    async findActiveSession(userId) {
      const row = await prisma.studySession.findFirst({
        where: { userId, status: { in: ['RUNNING', 'PAUSED'] } },
        orderBy: { startedAt: 'desc' },
        include: { subject: { select: { name: true, color: true } }, topic: { select: { title: true } } },
      });
      return row ? mapSession(row) : null;
    },

    async findSessionById(userId, sessionId) {
      const row = await prisma.studySession.findFirst({
        where: { id: sessionId, userId },
        include: { subject: { select: { name: true, color: true } }, topic: { select: { title: true } } },
      });
      return row ? mapSession(row) : null;
    },

    async listSessions(userId, filters) {
      const rows = await prisma.studySession.findMany({
        where: {
          userId,
          status: 'COMPLETED',
          ...(filters.subjectId ? { subjectId: filters.subjectId } : {}),
          ...(filters.studyType ? { studyType: filters.studyType } : {}),
        },
        orderBy: { startedAt: 'desc' },
        take: filters.limit,
        include: { subject: { select: { name: true, color: true } }, topic: { select: { title: true } } },
      });
      return rows.map(mapSession);
    },

    async listCompletedSessionsSince(userId, since) {
      const rows = await prisma.studySession.findMany({
        where: {
          userId,
          status: 'COMPLETED',
          startedAt: { gte: since },
        },
        orderBy: { startedAt: 'desc' },
        include: { subject: { select: { name: true, color: true } }, topic: { select: { title: true } } },
      });
      return rows.map(mapSession);
    },

    async createRunningSession(userId, input) {
      const row = await prisma.studySession.create({
        data: {
          userId,
          subjectId: input.subjectId,
          topicId: input.topicId,
          studyType: input.studyType,
          mode: input.mode,
          status: 'RUNNING',
          startedAt: input.startedAt,
          pauseLog: [],
          notes: input.notes,
          isManual: false,
        },
        include: { subject: { select: { name: true, color: true } }, topic: { select: { title: true } } },
      });
      return mapSession(row);
    },

    async createManualSession(userId, input) {
      const row = await prisma.studySession.create({
        data: {
          userId,
          subjectId: input.subjectId,
          topicId: input.topicId,
          studyType: input.studyType,
          mode: 'MANUAL',
          status: 'COMPLETED',
          startedAt: input.startedAt,
          endedAt: input.endedAt,
          totalPausedSeconds: input.totalPausedSeconds,
          netDurationSeconds: input.netDurationSeconds,
          pauseLog: [],
          notes: input.notes,
          isManual: true,
        },
        include: { subject: { select: { name: true, color: true } }, topic: { select: { title: true } } },
      });
      return mapSession(row);
    },

    async updateSession(userId, sessionId, patch) {
      const existing = await prisma.studySession.findFirst({
        where: { id: sessionId, userId },
      });
      if (!existing) return null;

      const row = await prisma.studySession.update({
        where: { id: sessionId },
        data: {
          status: patch.status,
          endedAt: patch.endedAt,
          pausedAt: patch.pausedAt,
          totalPausedSeconds: patch.totalPausedSeconds,
          netDurationSeconds: patch.netDurationSeconds,
          pauseLog: patch.pauseLog as Prisma.InputJsonValue | undefined,
          notes: patch.notes,
        },
        include: { subject: { select: { name: true, color: true } }, topic: { select: { title: true } } },
      });
      return mapSession(row);
    },

    async deleteSession(userId, sessionId) {
      const res = await prisma.studySession.deleteMany({
        where: { id: sessionId, userId },
      });
      return res.count > 0;
    },
  };
}
