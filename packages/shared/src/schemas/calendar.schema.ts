import { z } from 'zod';

export const calendarEventTypeSchema = z.enum([
  'STUDY_SESSION',
  'REVIEW',
  'EXAM',
  'MOCK_EXAM',
  'REMINDER',
]);

export type CalendarEventType = z.infer<typeof calendarEventTypeSchema>;

export const calendarEventItemSchema = z.object({
  id: z.string(),
  subjectId: z.string().nullable(),
  subjectName: z.string().nullable(),
  subjectColor: z.string().nullable(),
  topicId: z.string().nullable(),
  topicTitle: z.string().nullable(),
  title: z.string(),
  description: z.string().nullable(),
  eventType: calendarEventTypeSchema,
  startsAt: z.string(),
  endsAt: z.string(),
  isAllDay: z.boolean(),
  rrule: z.string().nullable(),
  reminderMinutes: z.number().int().nullable(),
  isCompleted: z.boolean(),
  externalProvider: z.string().nullable(),
  externalEventId: z.string().nullable(),
  externalEtag: z.string().nullable(),
  hasConflict: z.boolean().optional(),
});

export type CalendarEventItem = z.infer<typeof calendarEventItemSchema>;

export const createCalendarEventSchema = z
  .object({
    subjectId: z.string().nullable().optional().default(null),
    topicId: z.string().nullable().optional().default(null),
    title: z.string().min(2, 'Informe o título do evento').max(140),
    description: z.string().max(2000).nullable().optional().default(null),
    eventType: calendarEventTypeSchema.default('STUDY_SESSION'),
    startsAt: z.string().datetime('Data/hora inicial inválida'),
    endsAt: z.string().datetime('Data/hora final inválida'),
    isAllDay: z.boolean().default(false),
    rrule: z.string().max(300).nullable().optional().default(null),
    reminderMinutes: z.number().int().min(0).max(10080).nullable().optional().default(15),
  })
  .refine((data) => new Date(data.endsAt).getTime() > new Date(data.startsAt).getTime(), {
    message: 'O término deve ser posterior ao início',
    path: ['endsAt'],
  });

export type CreateCalendarEventInput = z.infer<typeof createCalendarEventSchema>;

export const updateCalendarEventSchema = z
  .object({
    subjectId: z.string().nullable().optional(),
    topicId: z.string().nullable().optional(),
    title: z.string().min(2).max(140).optional(),
    description: z.string().max(2000).nullable().optional(),
    eventType: calendarEventTypeSchema.optional(),
    startsAt: z.string().datetime().optional(),
    endsAt: z.string().datetime().optional(),
    isAllDay: z.boolean().optional(),
    rrule: z.string().max(300).nullable().optional(),
    reminderMinutes: z.number().int().min(0).max(10080).nullable().optional(),
    isCompleted: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.startsAt && data.endsAt) {
        return new Date(data.endsAt).getTime() > new Date(data.startsAt).getTime();
      }
      return true;
    },
    {
      message: 'O término deve ser posterior ao início',
      path: ['endsAt'],
    },
  );

export type UpdateCalendarEventInput = z.infer<typeof updateCalendarEventSchema>;

export const calendarRangeQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  eventType: calendarEventTypeSchema.optional(),
});

export type CalendarRangeQuery = z.infer<typeof calendarRangeQuerySchema>;

export const calendarConflictSchema = z.object({
  eventIdA: z.string(),
  eventIdB: z.string(),
  titleA: z.string(),
  titleB: z.string(),
  overlapMinutes: z.number().int().positive(),
  startIso: z.string(),
  endIso: z.string(),
});

export type CalendarConflict = z.infer<typeof calendarConflictSchema>;

export const calendarSummarySchema = z.object({
  totalPlannedMinutes: z.number().int().nonnegative(),
  totalActualMinutes: z.number().int().nonnegative(),
  adherencePct: z.number().nonnegative(),
  pendingCount: z.number().int().nonnegative(),
  overdueCount: z.number().int().nonnegative(),
  completedCount: z.number().int().nonnegative(),
  conflicts: z.array(calendarConflictSchema),
});

export type CalendarSummary = z.infer<typeof calendarSummarySchema>;

export function detectCalendarConflicts(
  events: Array<{
    id: string;
    title: string;
    startsAt: string;
    endsAt: string;
    isAllDay: boolean;
    isCompleted?: boolean;
  }>,
): CalendarConflict[] {
  const timed = events
    .filter((ev) => !ev.isAllDay)
    .map((ev) => ({
      ...ev,
      startMs: new Date(ev.startsAt).getTime(),
      endMs: new Date(ev.endsAt).getTime(),
    }))
    .filter((ev) => Number.isFinite(ev.startMs) && Number.isFinite(ev.endMs) && ev.endMs > ev.startMs)
    .sort((a, b) => a.startMs - b.startMs);

  const conflicts: CalendarConflict[] = [];

  for (let i = 0; i < timed.length; i += 1) {
    const a = timed[i]!;
    for (let j = i + 1; j < timed.length; j += 1) {
      const b = timed[j]!;
      if (b.startMs >= a.endMs) {
        break;
      }
      const overlapStart = Math.max(a.startMs, b.startMs);
      const overlapEnd = Math.min(a.endMs, b.endMs);
      const overlapMinutes = Math.round((overlapEnd - overlapStart) / 60000);
      if (overlapMinutes > 0) {
        conflicts.push({
          eventIdA: a.id,
          eventIdB: b.id,
          titleA: a.title,
          titleB: b.title,
          overlapMinutes,
          startIso: new Date(overlapStart).toISOString(),
          endIso: new Date(overlapEnd).toISOString(),
        });
      }
    }
  }

  return conflicts;
}
