import { useMemo, useRef, useState } from 'react';
import FullCalendar, {
  type CalendarRef,
  type DateClickInfo,
  type DatesSetInfo,
  type EventClickInfo,
  type EventDisplayInfo,
  type EventDropInfo,
  type EventHoveringInfo,
  type EventResizeDoneInfo,
} from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import timeGridPlugin from '@fullcalendar/react/timegrid';
import listPlugin from '@fullcalendar/react/list';
import interactionPlugin from '@fullcalendar/react/interaction';
import classicThemePlugin from '@fullcalendar/react/themes/classic';
import ptBrLocale from '@fullcalendar/react/locales/pt-br';
import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/classic/theme.css';
import '@fullcalendar/react/themes/classic/palette.css';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createCalendarEventSchema,
  type CalendarEventItem,
  type CalendarEventType,
} from '@sinapse/shared';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Badge,
  EmptyState,
  LiquidGlassSurface,
  MagneticButton,
  Skeleton,
  SurfaceCard,
} from '@sinapse/ui';
import { useAuth } from '@/contexts/AuthContext';
import {
  createCalendarEvent,
  deleteCalendarEvent,
  fetchCalendarSummary,
  listCalendarEvents,
  rescheduleOverdueEvents,
  updateCalendarEvent,
} from '@/services/calendar.service';
import { listSubjects } from '@/services/subjects.service';

const EVENT_TYPE_LABELS: Record<CalendarEventType, string> = {
  STUDY_SESSION: 'Sessão de estudo',
  REVIEW: 'Revisão',
  EXAM: 'Prova oficial',
  MOCK_EXAM: 'Simulado',
  REMINDER: 'Lembrete',
};

const calendarFormSchema = z.object({
  title: z.string().min(2, 'Informe o título do evento').max(140),
  subjectId: z.string().optional(),
  eventType: z.enum(['STUDY_SESSION', 'REVIEW', 'EXAM', 'MOCK_EXAM', 'REMINDER']).default('STUDY_SESSION'),
  startsAtLocal: z.string().min(1, 'Informe início'),
  endsAtLocal: z.string().min(1, 'Informe término'),
  rruleFreq: z.enum(['NONE', 'DAILY', 'WEEKLY']).default('NONE'),
  reminderMinutes: z.coerce.number().int().min(0).max(1440).default(15),
  description: z.string().max(1000).optional(),
});

type CalendarFormValues = z.input<typeof calendarFormSchema>;

function toLocalDateTimeInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

type CalendarViewMode = 'timeGridWeek' | 'dayGridMonth' | 'timeGridDay' | 'listWeek';

const CALENDAR_VIEWS: Array<{ id: CalendarViewMode; label: string }> = [
  { id: 'timeGridWeek', label: 'Semana' },
  { id: 'dayGridMonth', label: 'Mês' },
  { id: 'timeGridDay', label: 'Dia' },
  { id: 'listWeek', label: 'Lista' },
];

export function CalendarPage({ embedded = false }: { embedded?: boolean }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const calendarRef = useRef<CalendarRef | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEventItem | null>(null);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<CalendarViewMode>('timeGridWeek');
  const [calendarTitle, setCalendarTitle] = useState('');
  const [hoveredEvent, setHoveredEvent] = useState<{
    item: CalendarEventItem;
    x: number;
    y: number;
  } | null>(null);

  const {
    data: events = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['calendar-events', isAuthenticated],
    queryFn: () => listCalendarEvents(isAuthenticated),
  });

  const { data: summary } = useQuery({
    queryKey: ['calendar-summary', isAuthenticated],
    queryFn: () => fetchCalendarSummary(isAuthenticated),
  });

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects', isAuthenticated],
    queryFn: () => listSubjects(isAuthenticated),
  });

  const invalidateCalendar = () => {
    void queryClient.invalidateQueries({ queryKey: ['calendar-events'] });
    void queryClient.invalidateQueries({ queryKey: ['calendar-summary'] });
  };

  const form = useForm<CalendarFormValues>({
    resolver: zodResolver(calendarFormSchema),
    defaultValues: {
      title: '',
      subjectId: '',
      eventType: 'STUDY_SESSION',
      startsAtLocal: toLocalDateTimeInput(new Date().toISOString()),
      endsAtLocal: toLocalDateTimeInput(new Date(Date.now() + 90 * 60000).toISOString()),
      rruleFreq: 'NONE',
      reminderMinutes: 15,
      description: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: (payload: Parameters<typeof createCalendarEvent>[1]) =>
      createCalendarEvent(isAuthenticated, payload),
    onSuccess: () => {
      invalidateCalendar();
      setModalOpen(false);
      setStatusMessage('Evento agendado no calendário inteligente.');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (args: { id: string; patch: Parameters<typeof updateCalendarEvent>[2] }) =>
      updateCalendarEvent(isAuthenticated, args.id, args.patch),
    onSuccess: () => {
      invalidateCalendar();
      setModalOpen(false);
      setEditingEvent(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCalendarEvent(isAuthenticated, id),
    onSuccess: () => {
      invalidateCalendar();
      setModalOpen(false);
      setEditingEvent(null);
      setStatusMessage('Evento removido do calendário.');
    },
  });

  const rescheduleMutation = useMutation({
    mutationFn: () => rescheduleOverdueEvents(isAuthenticated),
    onSuccess: (res) => {
      invalidateCalendar();
      setStatusMessage(
        res.rescheduledCount > 0
          ? `${res.rescheduledCount} atividade(s) atrasada(s) reagendada(s) para amanhã.`
          : 'Nenhuma atividade atrasada pendente.',
      );
    },
  });

  const calendarEvents = useMemo(
    () =>
      events.map((ev) => ({
        id: ev.id,
        title: ev.title,
        start: ev.startsAt,
        end: ev.endsAt,
        allDay: ev.isAllDay,
        backgroundColor: `${ev.subjectColor ?? '#B8A6FF'}26`,
        borderColor: ev.subjectColor ?? '#B8A6FF',
        textColor: 'var(--sinapse-text-primary)',
        classNames: [
          ev.hasConflict ? 'sinapse-event-conflict' : '',
          ev.isCompleted ? 'sinapse-event-completed' : '',
        ].filter(Boolean),
        extendedProps: { raw: ev },
      })),
    [events],
  );

  const handleViewChange = (viewId: CalendarViewMode) => {
    setCurrentView(viewId);
    calendarRef.current?.getApi?.()?.changeView(viewId);
  };

  const handleNav = (action: 'prev' | 'next' | 'today') => {
    const api = calendarRef.current?.getApi?.();
    if (!api) return;
    if (action === 'prev') api.prev();
    else if (action === 'next') api.next();
    else api.today();
  };

  const handleDatesSet = (arg: DatesSetInfo) => {
    setCalendarTitle(arg.view.title);
  };

  const handleEventMouseEnter = (info: EventHoveringInfo) => {
    const raw = (info.event.extendedProps as { raw?: CalendarEventItem }).raw;
    if (!raw) return;
    const rect = info.el.getBoundingClientRect();
    setHoveredEvent({
      item: raw,
      x: Math.min(window.innerWidth - 280, Math.max(16, rect.left)),
      y: Math.max(16, rect.top - 12),
    });
  };

  const handleEventMouseLeave = () => {
    setHoveredEvent(null);
  };

  const renderEventContent = (arg: EventDisplayInfo) => {
    const raw = (arg.event.extendedProps as { raw?: CalendarEventItem }).raw;
    const dotColor = raw?.subjectColor ?? '#B8A6FF';
    return (
      <div className="flex min-w-0 items-center gap-1.5 overflow-hidden px-1.5 py-0.5 text-[11px] leading-tight">
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: dotColor }}
        />
        {arg.timeText ? (
          <span className="shrink-0 font-mono text-[10px] text-[var(--sinapse-text-secondary)]">
            {arg.timeText}
          </span>
        ) : null}
        <span className="sinapse-fc-event-title truncate font-medium text-[var(--sinapse-text-primary)]">
          {arg.event.title}
        </span>
        {raw?.isCompleted ? (
          <Check className="ml-auto h-3 w-3 shrink-0 text-[var(--sinapse-success)]" />
        ) : null}
      </div>
    );
  };

  const openNewModal = (startDate?: Date) => {
    const start = startDate ?? new Date();
    const end = new Date(start.getTime() + 90 * 60000);
    setEditingEvent(null);
    form.reset({
      title: '',
      subjectId: subjects[0]?.id ?? '',
      eventType: 'STUDY_SESSION',
      startsAtLocal: toLocalDateTimeInput(start.toISOString()),
      endsAtLocal: toLocalDateTimeInput(end.toISOString()),
      rruleFreq: 'NONE',
      reminderMinutes: 15,
      description: '',
    });
    setShowMoreOptions(false);
    setModalOpen(true);
  };

  const handleDateClick = (arg: DateClickInfo) => {
    openNewModal(arg.date);
  };

  const handleEventClick = (arg: EventClickInfo) => {
    const ev = (arg.event.extendedProps as { raw?: CalendarEventItem }).raw;
    if (!ev) return;
    setEditingEvent(ev);
    form.reset({
      title: ev.title,
      subjectId: ev.subjectId ?? '',
      eventType: ev.eventType,
      startsAtLocal: toLocalDateTimeInput(ev.startsAt),
      endsAtLocal: toLocalDateTimeInput(ev.endsAt),
      rruleFreq: ev.rrule?.includes('DAILY')
        ? 'DAILY'
        : ev.rrule?.includes('WEEKLY')
          ? 'WEEKLY'
          : 'NONE',
      reminderMinutes: ev.reminderMinutes ?? 15,
      description: ev.description ?? '',
    });
    setShowMoreOptions(Boolean(ev.rrule || ev.description || ev.eventType !== 'STUDY_SESSION'));
    setModalOpen(true);
  };

  const handleDropOrResize = (arg: EventDropInfo | EventResizeDoneInfo) => {
    if (!arg.event.start) return;
    const end = arg.event.end ?? new Date(arg.event.start.getTime() + 60 * 60000);
    updateMutation.mutate({
      id: arg.event.id,
      patch: {
        startsAt: arg.event.start.toISOString(),
        endsAt: end.toISOString(),
      },
    });
  };

  const onSubmit = form.handleSubmit((raw) => {
    const values = calendarFormSchema.parse(raw);
    const startsAt = new Date(values.startsAtLocal).toISOString();
    const endsAt = new Date(values.endsAtLocal).toISOString();
    const rrule =
      values.rruleFreq === 'DAILY'
        ? 'FREQ=DAILY;COUNT=14'
        : values.rruleFreq === 'WEEKLY'
          ? 'FREQ=WEEKLY;COUNT=8'
          : null;

    if (editingEvent) {
      updateMutation.mutate({
        id: editingEvent.id,
        patch: {
          title: values.title,
          subjectId: values.subjectId || null,
          eventType: values.eventType,
          startsAt,
          endsAt,
          rrule,
          reminderMinutes: values.reminderMinutes,
          description: values.description || null,
        },
      });
      return;
    }

    const parsed = createCalendarEventSchema.parse({
      title: values.title,
      subjectId: values.subjectId || null,
      eventType: values.eventType,
      startsAt,
      endsAt,
      isAllDay: false,
      rrule,
      reminderMinutes: values.reminderMinutes,
      description: values.description || null,
    });
    createMutation.mutate(parsed);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        {!embedded ? (
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--sinapse-text-secondary)]">
              Agenda de blocos e prazos
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--sinapse-text-primary)] sm:text-3xl">
              Calendário inteligente
            </h1>
          </div>
        ) : (
          <div>
            <h2 className="text-base font-semibold text-[var(--sinapse-text-primary)]">
              Calendário inteligente
            </h2>
            <p className="text-xs text-[var(--sinapse-text-secondary)]">
              Organize seus blocos semanais e acompanhe eventos agendados
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => rescheduleMutation.mutate()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--sinapse-text-primary)] transition hover:border-[var(--sinapse-border-strong)]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[var(--sinapse-accent)]" />
            Reagendar atrasadas ({summary?.overdueCount ?? 0})
          </button>
          <MagneticButton size="sm" variant="primary" onClick={() => openNewModal()}>
            <Plus className="h-3.5 w-3.5" />
            Novo evento
          </MagneticButton>
        </div>
      </div>

      {statusMessage ? (
        <div className="flex items-center justify-between rounded-2xl border border-[var(--sinapse-success)]/30 bg-[var(--sinapse-success-soft)] px-4 py-2.5 text-xs text-[var(--sinapse-success)]">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Fechar aviso"
            className="cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <SurfaceCard className="p-4">
          <p className="text-xs text-[var(--sinapse-text-secondary)]">Planejado vs Realizado</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--sinapse-text-primary)]">
            {Math.round(((summary?.totalActualMinutes ?? 0) / 60) * 10) / 10}h{' '}
            <span className="text-sm font-normal text-[var(--sinapse-text-secondary)]">
              / {Math.round(((summary?.totalPlannedMinutes ?? 0) / 60) * 10) / 10}h
            </span>
          </p>
          <p className="mt-1 text-xs text-[var(--sinapse-success)]">
            {summary?.adherencePct ?? 0}% de aderência
          </p>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <p className="text-xs text-[var(--sinapse-text-secondary)]">Blocos pendentes</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--sinapse-text-primary)]">
            {summary?.pendingCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-[var(--sinapse-text-secondary)]">
            {summary?.completedCount ?? 0} concluídos no período
          </p>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <p className="text-xs text-[var(--sinapse-text-secondary)]">Conflitos de horário</p>
          <p className="mt-1 flex items-center gap-2 font-mono text-2xl font-semibold tabular-nums text-[var(--sinapse-text-primary)]">
            {summary?.conflicts.length ?? 0}
            {(summary?.conflicts.length ?? 0) > 0 ? (
              <AlertTriangle className="h-5 w-5 text-[var(--sinapse-warning)]" />
            ) : null}
          </p>
          <p className="mt-1 truncate text-xs text-[var(--sinapse-text-secondary)]">
            {(summary?.conflicts.length ?? 0) > 0
              ? `${summary!.conflicts[0]!.titleA} × ${summary!.conflicts[0]!.titleB}`
              : 'Sem sobreposições detectadas'}
          </p>
        </SurfaceCard>
      </div>

      <SurfaceCard className="sinapse-fc p-4 sm:p-6">
        {/* Toolbar Premium em Liquid Glass */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <LiquidGlassSurface variant="pill" className="inline-flex items-center gap-0.5 p-1">
              <button
                type="button"
                onClick={() => handleNav('prev')}
                aria-label="Período anterior"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[var(--sinapse-text-secondary)] transition-colors hover:text-[var(--sinapse-text-primary)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleNav('today')}
                className="cursor-pointer rounded-full px-3 py-1 text-xs font-medium text-[var(--sinapse-text-primary)] transition-colors hover:bg-[var(--sinapse-accent-soft)]"
              >
                Hoje
              </button>
              <button
                type="button"
                onClick={() => handleNav('next')}
                aria-label="Próximo período"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[var(--sinapse-text-secondary)] transition-colors hover:text-[var(--sinapse-text-primary)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </LiquidGlassSurface>

            <span className="text-sm font-semibold capitalize tracking-tight text-[var(--sinapse-text-primary)]">
              {calendarTitle || 'Semana atual'}
            </span>
          </div>

          <LiquidGlassSurface
            variant="pill"
            role="group"
            aria-label="Alternar visualização do calendário"
            className="inline-flex items-center gap-1 p-1"
          >
            {CALENDAR_VIEWS.map((view) => (
              <button
                key={view.id}
                type="button"
                onClick={() => handleViewChange(view.id)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-all ${
                  currentView === view.id
                    ? 'bg-[var(--sinapse-accent)] font-semibold text-[#09090B] shadow-sm'
                    : 'text-[var(--sinapse-text-secondary)] hover:text-[var(--sinapse-text-primary)]'
                }`}
              >
                {view.label}
              </button>
            ))}
          </LiquidGlassSurface>
        </div>

        {!isLoading && !isError && events.length === 0 ? (
          <div className="mb-4">
            <EmptyState
              compact
              icon={<CalendarDays className="h-5 w-5" />}
              title="Sua agenda está livre"
              description="Clique em qualquer horário abaixo ou crie um bloco para organizar sua semana."
              action={
                <MagneticButton size="sm" variant="primary" onClick={() => openNewModal()}>
                  <Plus className="h-3.5 w-3.5" />
                  Agendar primeiro bloco
                </MagneticButton>
              }
            />
          </div>
        ) : null}

        {isLoading ? (
          <Skeleton className="h-96 w-full" />
        ) : isError ? (
          <EmptyState
            variant="error"
            icon={<AlertTriangle className="h-5 w-5" />}
            title="Não foi possível carregar sua agenda"
            description="Verifique sua conexão e tente atualizar o calendário."
            action={
              <MagneticButton size="sm" variant="subtle" onClick={() => void refetch()}>
                Tentar novamente
              </MagneticButton>
            }
          />
        ) : (
          <FullCalendar
            ref={calendarRef}
            plugins={[
              classicThemePlugin,
              dayGridPlugin,
              timeGridPlugin,
              listPlugin,
              interactionPlugin,
            ]}
            initialView={currentView}
            locale={ptBrLocale}
            headerToolbar={false}
            height="auto"
            editable
            selectable
            nowIndicator
            slotMinTime="05:00:00"
            slotMaxTime="23:30:00"
            events={calendarEvents}
            datesSet={handleDatesSet}
            eventContent={renderEventContent}
            eventMouseEnter={handleEventMouseEnter}
            eventMouseLeave={handleEventMouseLeave}
            dateClick={handleDateClick}
            eventClick={handleEventClick}
            eventDrop={handleDropOrResize}
            eventResize={handleDropOrResize}
          />
        )}
      </SurfaceCard>

      {hoveredEvent ? (
        <div
          style={{
            left: `${hoveredEvent.x}px`,
            top: `${hoveredEvent.y}px`,
            transform: 'translateY(-100%)',
          }}
          className="pointer-events-none fixed z-40 max-w-xs"
        >
          <LiquidGlassSurface variant="pill" className="space-y-1.5 rounded-2xl px-3.5 py-2.5 text-xs shadow-xl">
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: hoveredEvent.item.subjectColor ?? '#B8A6FF' }}
              />
              <span className="truncate font-semibold text-[var(--sinapse-text-primary)]">
                {hoveredEvent.item.title}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--sinapse-text-secondary)]">
              <span className="font-mono">
                {new Date(hoveredEvent.item.startsAt).toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                —{' '}
                {new Date(hoveredEvent.item.endsAt).toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              <span>·</span>
              <span>
                {Math.max(
                  15,
                  Math.round(
                    (new Date(hoveredEvent.item.endsAt).getTime() -
                      new Date(hoveredEvent.item.startsAt).getTime()) /
                      60000,
                  ),
                )}{' '}
                min
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Badge tone="accent">{EVENT_TYPE_LABELS[hoveredEvent.item.eventType]}</Badge>
              {hoveredEvent.item.hasConflict ? (
                <Badge tone="warning">Conflito</Badge>
              ) : null}
            </div>
          </LiquidGlassSurface>
        </div>
      ) : null}

      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={editingEvent ? 'Editar evento no calendário' : 'Novo evento no calendário'}
        >
          <LiquidGlassSurface variant="modal" className="w-full max-w-lg p-6">
            <div className="flex items-center justify-between gap-4 border-b border-[var(--sinapse-border)] pb-3">
              <h2 className="text-lg font-semibold text-[var(--sinapse-text-primary)]">
                {editingEvent ? 'Editar bloco agendado' : 'Agendar no calendário'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setEditingEvent(null);
                }}
                className="cursor-pointer rounded-lg p-1.5 text-[var(--sinapse-text-secondary)] hover:bg-[var(--sinapse-bg-surface)]"
                aria-label="Fechar modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={onSubmit} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-medium text-[var(--sinapse-text-secondary)]">Título</label>
                <input
                  {...form.register('title')}
                  placeholder="Ex.: Simulado FGV ou Revisão de Atos"
                  className="mt-1 w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3.5 py-2 text-sm text-[var(--sinapse-text-primary)] outline-none focus:border-[var(--sinapse-accent)]"
                />
                {form.formState.errors.title ? (
                  <p className="mt-1 text-xs text-[var(--sinapse-danger)]">
                    {form.formState.errors.title.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="text-xs font-medium text-[var(--sinapse-text-secondary)]">Disciplina (opcional)</label>
                <select
                  {...form.register('subjectId')}
                  className="mt-1 w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)] outline-none focus:border-[var(--sinapse-accent)]"
                >
                  <option value="">Geral / Sem disciplina</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-[var(--sinapse-text-secondary)]">Início</label>
                  <input
                    type="datetime-local"
                    {...form.register('startsAtLocal')}
                    className="mt-1 w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)] outline-none focus:border-[var(--sinapse-accent)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--sinapse-text-secondary)]">Término</label>
                  <input
                    type="datetime-local"
                    {...form.register('endsAtLocal')}
                    className="mt-1 w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)] outline-none focus:border-[var(--sinapse-accent)]"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowMoreOptions((prev) => !prev)}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-3 py-2 text-xs text-[var(--sinapse-text-secondary)] hover:text-[var(--sinapse-text-primary)]"
              >
                <span>Mais opções (tipo, repetição e lembrete)</span>
                {showMoreOptions ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              <div className={showMoreOptions ? 'space-y-3' : 'hidden'}>
                <div>
                  <label className="text-xs font-medium text-[var(--sinapse-text-secondary)]">Tipo de evento</label>
                  <select
                    {...form.register('eventType')}
                    className="mt-1 w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)] outline-none focus:border-[var(--sinapse-accent)]"
                  >
                    {(Object.keys(EVENT_TYPE_LABELS) as CalendarEventType[]).map((key) => (
                      <option key={key} value={key}>
                        {EVENT_TYPE_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium text-[var(--sinapse-text-secondary)]">Recorrência</label>
                    <select
                      {...form.register('rruleFreq')}
                      className="mt-1 w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)] outline-none focus:border-[var(--sinapse-accent)]"
                    >
                      <option value="NONE">Evento único</option>
                      <option value="DAILY">Diário (14 dias)</option>
                      <option value="WEEKLY">Semanal (8 semanas)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--sinapse-text-secondary)]">Lembrete (min antes)</label>
                    <input
                      type="number"
                      min={0}
                      max={1440}
                      {...form.register('reminderMinutes')}
                      className="mt-1 w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)] outline-none focus:border-[var(--sinapse-accent)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-[var(--sinapse-text-secondary)]">Observações</label>
                  <textarea
                    rows={2}
                    {...form.register('description')}
                    placeholder="Capítulos, tópicos ou caderno de questões alvo..."
                    className="mt-1 w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)] outline-none focus:border-[var(--sinapse-accent)]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                {editingEvent ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateMutation.mutate({
                          id: editingEvent.id,
                          patch: { isCompleted: !editingEvent.isCompleted },
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--sinapse-success)]/30 bg-[var(--sinapse-success-soft)] px-3 py-2 text-xs font-medium text-[var(--sinapse-success)]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {editingEvent.isCompleted ? 'Reabrir' : 'Concluir'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(editingEvent.id)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[var(--sinapse-danger)]/30 bg-[var(--sinapse-danger-soft)] px-3 py-2 text-xs font-medium text-[var(--sinapse-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Excluir
                    </button>
                  </div>
                ) : (
                  <span />
                )}

                <MagneticButton type="submit" size="sm" variant="primary">
                  {editingEvent ? 'Salvar alterações' : 'Agendar bloco'}
                </MagneticButton>
              </div>
            </form>
          </LiquidGlassSurface>
        </div>
      ) : null}
    </div>
  );
}
