import {
  detectCalendarConflicts,
  type CalendarEventItem,
  type CalendarEventType,
  type CalendarSummary,
  type CreateCalendarEventInput,
  type UpdateCalendarEventInput,
} from '@sinapse/shared';
import { AppError } from '../domain/errors.js';
import type {
  CalendarRepository,
  StoredCalendarEventRecord,
  StudySessionRepository,
  SubjectRepository,
} from '../repositories/contracts.js';

function mapEvent(
  ev: StoredCalendarEventRecord,
  conflictIds: Set<string>,
): CalendarEventItem {
  return {
    id: ev.id,
    subjectId: ev.subjectId,
    subjectName: ev.subjectName,
    subjectColor: ev.subjectColor,
    topicId: ev.topicId,
    topicTitle: ev.topicTitle,
    title: ev.title,
    description: ev.description,
    eventType: ev.eventType,
    startsAt: ev.startsAt.toISOString(),
    endsAt: ev.endsAt.toISOString(),
    isAllDay: ev.isAllDay,
    rrule: ev.rrule,
    reminderMinutes: ev.reminderMinutes,
    isCompleted: ev.isCompleted,
    externalProvider: ev.externalProvider,
    externalEventId: ev.externalEventId,
    externalEtag: ev.externalEtag,
    hasConflict: conflictIds.has(ev.id),
  };
}

export class CalendarService {
  constructor(
    private readonly calendarRepo: CalendarRepository,
    private readonly subjectRepo: SubjectRepository,
    private readonly sessionRepo: StudySessionRepository,
  ) {}

  async listEvents(
    userId: string,
    filters: { from?: string; to?: string; eventType?: CalendarEventType },
  ): Promise<CalendarEventItem[]> {
    const records = await this.calendarRepo.listEvents(userId, {
      from: filters.from ? new Date(filters.from) : undefined,
      to: filters.to ? new Date(filters.to) : undefined,
      eventType: filters.eventType,
    });

    const conflicts = detectCalendarConflicts(
      records.map((r) => ({
        id: r.id,
        title: r.title,
        startsAt: r.startsAt.toISOString(),
        endsAt: r.endsAt.toISOString(),
        isAllDay: r.isAllDay,
        isCompleted: r.isCompleted,
      })),
    );
    const conflictIds = new Set<string>();
    for (const c of conflicts) {
      conflictIds.add(c.eventIdA);
      conflictIds.add(c.eventIdB);
    }

    return records.map((r) => mapEvent(r, conflictIds));
  }

  async getSummary(
    userId: string,
    filters: { from?: string; to?: string },
  ): Promise<CalendarSummary> {
    const now = new Date();
    const defaultFrom = new Date(now);
    defaultFrom.setDate(defaultFrom.getDate() - 30);
    const fromDate = filters.from ? new Date(filters.from) : defaultFrom;
    const toDate = filters.to
      ? new Date(filters.to)
      : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const [events, sessions] = await Promise.all([
      this.calendarRepo.listEvents(userId, { from: fromDate, to: toDate }),
      this.sessionRepo.listCompletedSessionsSince(userId, fromDate),
    ]);

    const studyEvents = events.filter(
      (ev) =>
        ev.eventType === 'STUDY_SESSION' ||
        ev.eventType === 'REVIEW' ||
        ev.eventType === 'MOCK_EXAM',
    );
    const totalPlannedMinutes = studyEvents.reduce((acc, ev) => {
      const mins = Math.max(0, Math.round((ev.endsAt.getTime() - ev.startsAt.getTime()) / 60000));
      return acc + (ev.isAllDay ? 60 : mins);
    }, 0);

    const totalActualSeconds = sessions
      .filter((s) => s.startedAt <= toDate)
      .reduce((acc, s) => acc + s.netDurationSeconds, 0);
    const totalActualMinutes = Math.round(totalActualSeconds / 60);

    const adherencePct =
      totalPlannedMinutes > 0
        ? Math.min(200, Math.round((totalActualMinutes / totalPlannedMinutes) * 100))
        : 0;

    const completedCount = events.filter((e) => e.isCompleted).length;
    const pendingCount = events.filter((e) => !e.isCompleted).length;
    const overdueCount = events.filter((e) => !e.isCompleted && e.endsAt < now).length;

    const conflicts = detectCalendarConflicts(
      events.map((r) => ({
        id: r.id,
        title: r.title,
        startsAt: r.startsAt.toISOString(),
        endsAt: r.endsAt.toISOString(),
        isAllDay: r.isAllDay,
        isCompleted: r.isCompleted,
      })),
    );

    return {
      totalPlannedMinutes,
      totalActualMinutes,
      adherencePct,
      pendingCount,
      overdueCount,
      completedCount,
      conflicts,
    };
  }

  async createEvent(
    userId: string,
    input: CreateCalendarEventInput,
  ): Promise<CalendarEventItem> {
    if (input.subjectId) {
      const subj = await this.subjectRepo.findSubjectById(userId, input.subjectId);
      if (!subj) {
        throw new AppError('Disciplina não encontrada.', 404, 'SUBJECT_NOT_FOUND');
      }
    }
    if (input.topicId) {
      const topic = await this.subjectRepo.findTopicById(userId, input.topicId);
      if (!topic) {
        throw new AppError('Assunto não encontrado.', 404, 'TOPIC_NOT_FOUND');
      }
    }

    const created = await this.calendarRepo.createEvent(userId, input);
    return mapEvent(created, new Set());
  }

  async updateEvent(
    userId: string,
    eventId: string,
    input: UpdateCalendarEventInput,
  ): Promise<CalendarEventItem> {
    const existing = await this.calendarRepo.findEventById(userId, eventId);
    if (!existing) {
      throw new AppError('Evento não encontrado.', 404, 'CALENDAR_EVENT_NOT_FOUND');
    }

    const nextStart = input.startsAt ? new Date(input.startsAt) : existing.startsAt;
    const nextEnd = input.endsAt ? new Date(input.endsAt) : existing.endsAt;
    if (nextEnd.getTime() <= nextStart.getTime()) {
      throw new AppError(
        'O horário de término deve ser posterior ao início.',
        400,
        'INVALID_EVENT_RANGE',
      );
    }

    if (input.subjectId) {
      const subj = await this.subjectRepo.findSubjectById(userId, input.subjectId);
      if (!subj) {
        throw new AppError('Disciplina não encontrada.', 404, 'SUBJECT_NOT_FOUND');
      }
    }

    const updated = await this.calendarRepo.updateEvent(userId, eventId, input);
    if (!updated) {
      throw new AppError('Evento não encontrado.', 404, 'CALENDAR_EVENT_NOT_FOUND');
    }
    return mapEvent(updated, new Set());
  }

  async rescheduleOverdue(
    userId: string,
    targetStartIso?: string,
  ): Promise<{ rescheduledCount: number; events: CalendarEventItem[] }> {
    const now = new Date();
    const allEvents = await this.calendarRepo.listEvents(userId, {});
    const overdue = allEvents.filter((e) => !e.isCompleted && e.endsAt < now);

    if (overdue.length === 0) {
      return { rescheduledCount: 0, events: [] };
    }

    const baseCursor = targetStartIso
      ? new Date(targetStartIso)
      : (() => {
          const d = new Date(now);
          d.setDate(d.getDate() + 1);
          d.setHours(9, 0, 0, 0);
          return d;
        })();

    let cursorMs = baseCursor.getTime();
    const updatedList: CalendarEventItem[] = [];

    for (const ev of overdue) {
      const durationMs = Math.max(30 * 60000, ev.endsAt.getTime() - ev.startsAt.getTime());
      const newStart = new Date(cursorMs);
      const newEnd = new Date(cursorMs + durationMs);
      const updated = await this.calendarRepo.updateEvent(userId, ev.id, {
        startsAt: newStart.toISOString(),
        endsAt: newEnd.toISOString(),
      });
      if (updated) {
        updatedList.push(mapEvent(updated, new Set()));
      }
      cursorMs = newEnd.getTime() + 15 * 60000;
    }

    return {
      rescheduledCount: updatedList.length,
      events: updatedList,
    };
  }

  async deleteEvent(userId: string, eventId: string): Promise<void> {
    const deleted = await this.calendarRepo.deleteEvent(userId, eventId);
    if (!deleted) {
      throw new AppError('Evento não encontrado.', 404, 'CALENDAR_EVENT_NOT_FOUND');
    }
  }
}
