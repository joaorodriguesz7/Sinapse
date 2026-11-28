import type { PrismaClient } from '@prisma/client';
import type { CalendarRepository, StoredCalendarEventRecord } from '../contracts.js';

function mapCalendarEvent(raw: {
  id: string;
  userId: string;
  subjectId: string | null;
  topicId: string | null;
  title: string;
  description: string | null;
  eventType: StoredCalendarEventRecord['eventType'];
  startsAt: Date;
  endsAt: Date;
  isAllDay: boolean;
  rrule: string | null;
  reminderMinutes: number | null;
  isCompleted: boolean;
  externalProvider: string | null;
  externalEventId: string | null;
  externalEtag: string | null;
  subject: { name: string; color: string } | null;
  topic: { title: string } | null;
}): StoredCalendarEventRecord {
  return {
    id: raw.id,
    userId: raw.userId,
    subjectId: raw.subjectId,
    subjectName: raw.subject?.name ?? null,
    subjectColor: raw.subject?.color ?? null,
    topicId: raw.topicId,
    topicTitle: raw.topic?.title ?? null,
    title: raw.title,
    description: raw.description,
    eventType: raw.eventType,
    startsAt: raw.startsAt,
    endsAt: raw.endsAt,
    isAllDay: raw.isAllDay,
    rrule: raw.rrule,
    reminderMinutes: raw.reminderMinutes,
    isCompleted: raw.isCompleted,
    externalProvider: raw.externalProvider,
    externalEventId: raw.externalEventId,
    externalEtag: raw.externalEtag,
  };
}

const includeRelations = {
  subject: { select: { name: true, color: true } },
  topic: { select: { title: true } },
};

export function createPrismaCalendarRepository(prisma: PrismaClient): CalendarRepository {
  return {
    async listEvents(userId, filters) {
      const rows = await prisma.calendarEvent.findMany({
        where: {
          userId,
          ...(filters.eventType ? { eventType: filters.eventType } : {}),
          ...(filters.from || filters.to
            ? {
                startsAt: {
                  ...(filters.from ? { gte: filters.from } : {}),
                  ...(filters.to ? { lte: filters.to } : {}),
                },
              }
            : {}),
        },
        orderBy: { startsAt: 'asc' },
        include: includeRelations,
      });
      return rows.map(mapCalendarEvent);
    },

    async findEventById(userId, eventId) {
      const row = await prisma.calendarEvent.findFirst({
        where: { id: eventId, userId },
        include: includeRelations,
      });
      return row ? mapCalendarEvent(row) : null;
    },

    async createEvent(userId, input) {
      const row = await prisma.calendarEvent.create({
        data: {
          userId,
          subjectId: input.subjectId ?? null,
          topicId: input.topicId ?? null,
          title: input.title.trim(),
          description: input.description ?? null,
          eventType: input.eventType,
          startsAt: new Date(input.startsAt),
          endsAt: new Date(input.endsAt),
          isAllDay: input.isAllDay,
          rrule: input.rrule ?? null,
          reminderMinutes: input.reminderMinutes ?? null,
        },
        include: includeRelations,
      });
      return mapCalendarEvent(row);
    },

    async updateEvent(userId, eventId, input) {
      const existing = await prisma.calendarEvent.findFirst({
        where: { id: eventId, userId },
        select: { id: true },
      });
      if (!existing) return null;

      const row = await prisma.calendarEvent.update({
        where: { id: eventId },
        data: {
          ...(input.subjectId !== undefined ? { subjectId: input.subjectId } : {}),
          ...(input.topicId !== undefined ? { topicId: input.topicId } : {}),
          ...(input.title !== undefined ? { title: input.title.trim() } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.eventType !== undefined ? { eventType: input.eventType } : {}),
          ...(input.startsAt !== undefined ? { startsAt: new Date(input.startsAt) } : {}),
          ...(input.endsAt !== undefined ? { endsAt: new Date(input.endsAt) } : {}),
          ...(input.isAllDay !== undefined ? { isAllDay: input.isAllDay } : {}),
          ...(input.rrule !== undefined ? { rrule: input.rrule } : {}),
          ...(input.reminderMinutes !== undefined ? { reminderMinutes: input.reminderMinutes } : {}),
          ...(input.isCompleted !== undefined ? { isCompleted: input.isCompleted } : {}),
        },
        include: includeRelations,
      });
      return mapCalendarEvent(row);
    },

    async deleteEvent(userId, eventId) {
      const res = await prisma.calendarEvent.deleteMany({
        where: { id: eventId, userId },
      });
      return res.count > 0;
    },
  };
}
