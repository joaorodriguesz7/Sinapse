import {
  detectCalendarConflicts,
  type CalendarEventItem,
  type CalendarSummary,
  type CreateCalendarEventInput,
  type UpdateCalendarEventInput,
} from '@sinapse/shared';
import { apiRequest } from './api-client';
import { loadLocalSessionHistory } from './study-sessions.service';
import { loadLocalSubjects } from './subjects.service';

const DEMO_CALENDAR_KEY = 'sinapse:demo-calendar:v1';

function isoOffset(daysOffset: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function createInitialDemoEvents(): CalendarEventItem[] {
  return [
    {
      id: 'cal-1',
      subjectId: 'subj-const',
      subjectName: 'Direito Constitucional',
      subjectColor: '#B8A6FF',
      topicId: 'top-const-3',
      topicTitle: 'Controle de Constitucionalidade (ADI, ADC, ADPF)',
      title: 'Bloco Teoria — Controle Concentrado',
      description: 'Leitura de jurisprudência recente e esquematização.',
      eventType: 'STUDY_SESSION',
      startsAt: isoOffset(0, 9, 0),
      endsAt: isoOffset(0, 10, 40),
      isAllDay: false,
      rrule: null,
      reminderMinutes: 15,
      isCompleted: false,
      externalProvider: null,
      externalEventId: null,
      externalEtag: null,
    },
    {
      id: 'cal-2',
      subjectId: 'subj-adm',
      subjectName: 'Direito Administrativo',
      subjectColor: '#7DD3FC',
      topicId: 'top-adm-1',
      topicTitle: 'Atos Administrativos',
      title: 'Revisão Espaçada 7d — Atos e Poderes',
      description: 'Bateria de 25 questões CEBRASPE',
      eventType: 'REVIEW',
      startsAt: isoOffset(1, 14, 0),
      endsAt: isoOffset(1, 15, 15),
      isAllDay: false,
      rrule: null,
      reminderMinutes: 15,
      isCompleted: false,
      externalProvider: null,
      externalEventId: null,
      externalEtag: null,
    },
    {
      id: 'cal-3',
      subjectId: null,
      subjectName: null,
      subjectColor: '#FDE68A',
      topicId: null,
      topicTitle: null,
      title: 'Simulado Nacional — Bloco Completo',
      description: '120 itens C/E com cronômetro fechado e preenchimento de gabarito.',
      eventType: 'MOCK_EXAM',
      startsAt: isoOffset(3, 8, 30),
      endsAt: isoOffset(3, 12, 30),
      isAllDay: false,
      rrule: null,
      reminderMinutes: 60,
      isCompleted: false,
      externalProvider: null,
      externalEventId: null,
      externalEtag: null,
    },
    {
      id: 'cal-4',
      subjectId: 'subj-port',
      subjectName: 'Português',
      subjectColor: '#86EFAC',
      topicId: null,
      topicTitle: null,
      title: 'Sintaxe do Período Composto (Pendente)',
      description: 'Bloco atrasado pronto para reagendamento inteligente.',
      eventType: 'STUDY_SESSION',
      startsAt: isoOffset(-1, 18, 0),
      endsAt: isoOffset(-1, 19, 30),
      isAllDay: false,
      rrule: null,
      reminderMinutes: 15,
      isCompleted: false,
      externalProvider: null,
      externalEventId: null,
      externalEtag: null,
    },
  ];
}

export function loadLocalCalendarEvents(): CalendarEventItem[] {
  try {
    const raw = window.localStorage.getItem(DEMO_CALENDAR_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CalendarEventItem[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback
  }
  const initial = createInitialDemoEvents();
  saveLocalCalendarEvents(initial);
  return initial;
}

function saveLocalCalendarEvents(events: CalendarEventItem[]): void {
  try {
    window.localStorage.setItem(DEMO_CALENDAR_KEY, JSON.stringify(events));
  } catch {
    // Ignore storage error
  }
}

function attachConflicts(events: CalendarEventItem[]): CalendarEventItem[] {
  const conflicts = detectCalendarConflicts(events);
  const ids = new Set<string>();
  for (const c of conflicts) {
    ids.add(c.eventIdA);
    ids.add(c.eventIdB);
  }
  return events.map((ev) => ({ ...ev, hasConflict: ids.has(ev.id) }));
}

export async function listCalendarEvents(isAuthenticated: boolean): Promise<CalendarEventItem[]> {
  if (isAuthenticated) {
    return apiRequest<CalendarEventItem[]>('/api/v1/calendar/events');
  }
  return attachConflicts(loadLocalCalendarEvents());
}

export async function fetchCalendarSummary(isAuthenticated: boolean): Promise<CalendarSummary> {
  if (isAuthenticated) {
    return apiRequest<CalendarSummary>('/api/v1/calendar/summary');
  }
  const events = loadLocalCalendarEvents();
  const sessions = loadLocalSessionHistory();
  const now = new Date();
  const totalPlannedMinutes = events
    .filter((e) => e.eventType !== 'REMINDER' && e.eventType !== 'EXAM')
    .reduce(
      (acc, e) => acc + Math.max(0, Math.round((new Date(e.endsAt).getTime() - new Date(e.startsAt).getTime()) / 60000)),
      0,
    );
  const totalActualMinutes = Math.round(
    sessions.reduce((acc, s) => acc + s.netDurationSeconds, 0) / 60,
  );
  const conflicts = detectCalendarConflicts(events);
  return {
    totalPlannedMinutes,
    totalActualMinutes,
    adherencePct:
      totalPlannedMinutes > 0
        ? Math.min(200, Math.round((totalActualMinutes / totalPlannedMinutes) * 100))
        : 0,
    pendingCount: events.filter((e) => !e.isCompleted).length,
    overdueCount: events.filter((e) => !e.isCompleted && new Date(e.endsAt) < now).length,
    completedCount: events.filter((e) => e.isCompleted).length,
    conflicts,
  };
}

export async function createCalendarEvent(
  isAuthenticated: boolean,
  input: CreateCalendarEventInput,
): Promise<CalendarEventItem> {
  if (isAuthenticated) {
    return apiRequest<CalendarEventItem>('/api/v1/calendar/events', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  const subjects = loadLocalSubjects();
  const subj = input.subjectId ? subjects.find((s) => s.id === input.subjectId) : undefined;
  const topic = input.topicId
    ? subj?.topics.find((t) => t.id === input.topicId)
    : undefined;

  const created: CalendarEventItem = {
    id: `cal-${crypto.randomUUID()}`,
    subjectId: input.subjectId ?? null,
    subjectName: subj?.name ?? null,
    subjectColor: subj?.color ?? null,
    topicId: input.topicId ?? null,
    topicTitle: topic?.title ?? null,
    title: input.title.trim(),
    description: input.description ?? null,
    eventType: input.eventType,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    isAllDay: input.isAllDay,
    rrule: input.rrule ?? null,
    reminderMinutes: input.reminderMinutes ?? null,
    isCompleted: false,
    externalProvider: null,
    externalEventId: null,
    externalEtag: null,
  };

  const next = [created, ...loadLocalCalendarEvents()];
  saveLocalCalendarEvents(next);
  return created;
}

export async function updateCalendarEvent(
  isAuthenticated: boolean,
  eventId: string,
  input: UpdateCalendarEventInput,
): Promise<CalendarEventItem> {
  if (isAuthenticated) {
    return apiRequest<CalendarEventItem>(`/api/v1/calendar/events/${eventId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  }

  const subjects = loadLocalSubjects();
  const list = loadLocalCalendarEvents();
  const next = list.map((ev) => {
    if (ev.id !== eventId) return ev;
    const subj =
      input.subjectId !== undefined
        ? subjects.find((s) => s.id === input.subjectId)
        : ev.subjectId
          ? subjects.find((s) => s.id === ev.subjectId)
          : undefined;
    return {
      ...ev,
      ...input,
      subjectId: input.subjectId !== undefined ? input.subjectId : ev.subjectId,
      subjectName: subj?.name ?? null,
      subjectColor: subj?.color ?? null,
      title: input.title !== undefined ? input.title.trim() : ev.title,
    };
  });
  saveLocalCalendarEvents(next);
  return next.find((e) => e.id === eventId)!;
}

export async function rescheduleOverdueEvents(
  isAuthenticated: boolean,
): Promise<{ rescheduledCount: number }> {
  if (isAuthenticated) {
    return apiRequest<{ rescheduledCount: number }>('/api/v1/calendar/reschedule-overdue', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  const now = new Date();
  const list = loadLocalCalendarEvents();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  let cursor = tomorrow.getTime();
  let count = 0;

  const next = list.map((ev) => {
    if (!ev.isCompleted && new Date(ev.endsAt) < now) {
      const dur = Math.max(30 * 60000, new Date(ev.endsAt).getTime() - new Date(ev.startsAt).getTime());
      const startsAt = new Date(cursor).toISOString();
      const endsAt = new Date(cursor + dur).toISOString();
      cursor += dur + 15 * 60000;
      count += 1;
      return { ...ev, startsAt, endsAt };
    }
    return ev;
  });

  saveLocalCalendarEvents(next);
  return { rescheduledCount: count };
}

export async function deleteCalendarEvent(
  isAuthenticated: boolean,
  eventId: string,
): Promise<void> {
  if (isAuthenticated) {
    await apiRequest(`/api/v1/calendar/events/${eventId}`, { method: 'DELETE' });
    return;
  }
  saveLocalCalendarEvents(loadLocalCalendarEvents().filter((e) => e.id !== eventId));
}
