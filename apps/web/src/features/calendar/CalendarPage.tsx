import { useMemo, useState } from 'react';
import FullCalendar, {
  type DateClickInfo,
  type EventClickInfo,
  type EventDropInfo,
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
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { LiquidGlassSurface, SurfaceCard } from '@sinapse/ui';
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

export function CalendarPage({ embedded = false }: { embedded?: boolean }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEventItem | null>(null);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const { data: events = [], isLoading } = useQuery({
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
        color: ev.subjectColor ?? '#B8A6FF',
        classNames: [
          ev.hasConflict ? 'sinapse-event-conflict' : '',
          ev.isCompleted ? 'sinapse-event-completed' : '',
        ].filter(Boolean),
        extendedProps: { raw: ev },
      })),
    [events],
  );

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
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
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
            <p className="text-xs text-zinc-400">
              Organize seus blocos semanais e acompanhe eventos agendados
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => rescheduleMutation.mutate()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-[var(--sinapse-text-primary)] transition hover:bg-white/[0.09]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#B8A6FF]" />
            Reagendar atrasadas ({summary?.overdueCount ?? 0})
          </button>
          <button
            type="button"
            onClick={() => openNewModal()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B8A6FF] px-4 py-2 text-xs font-semibold text-[#09090B] shadow-sm transition hover:bg-[#c5b6ff]"
          >
            <Plus className="h-4 w-4" />
            Novo evento
          </button>
        </div>
      </div>

      {statusMessage ? (
        <div className="flex items-center justify-between rounded-2xl border border-[#86EFAC]/30 bg-[#86EFAC]/10 px-4 py-2.5 text-xs text-[#86EFAC]">
          <span>{statusMessage}</span>
          <button type="button" onClick={() => setStatusMessage(null)} aria-label="Fechar aviso">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <SurfaceCard className="p-4">
          <p className="text-xs text-zinc-400">Planejado vs Realizado</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--sinapse-text-primary)]">
            {Math.round((summary?.totalActualMinutes ?? 0) / 60 * 10) / 10}h{' '}
            <span className="text-sm font-normal text-zinc-400">
              / {Math.round((summary?.totalPlannedMinutes ?? 0) / 60 * 10) / 10}h
            </span>
          </p>
          <p className="mt-1 text-xs text-[#86EFAC]">{summary?.adherencePct ?? 0}% de aderência</p>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <p className="text-xs text-zinc-400">Blocos pendentes</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--sinapse-text-primary)]">
            {summary?.pendingCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {summary?.completedCount ?? 0} concluídos no período
          </p>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <p className="text-xs text-zinc-400">Conflitos de horário</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-semibold text-[var(--sinapse-text-primary)]">
            {summary?.conflicts.length ?? 0}
            {(summary?.conflicts.length ?? 0) > 0 ? (
              <AlertTriangle className="h-5 w-5 text-amber-400" />
            ) : null}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {(summary?.conflicts.length ?? 0) > 0
              ? `${summary!.conflicts[0]!.titleA} × ${summary!.conflicts[0]!.titleB}`
              : 'Sem sobreposições detectadas'}
          </p>
        </SurfaceCard>
      </div>

      <SurfaceCard className="sinapse-fc p-4 sm:p-6">
        {isLoading ? (
          <p className="py-12 text-center text-sm text-zinc-400">Carregando calendário...</p>
        ) : (
          <FullCalendar
            plugins={[
              classicThemePlugin,
              dayGridPlugin,
              timeGridPlugin,
              listPlugin,
              interactionPlugin,
            ]}
            initialView="timeGridWeek"
            locale={ptBrLocale}
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek',
            }}
            height="auto"
            editable
            selectable
            nowIndicator
            slotMinTime="05:00:00"
            slotMaxTime="23:30:00"
            events={calendarEvents}
            dateClick={handleDateClick}
            eventClick={handleEventClick}
            eventDrop={handleDropOrResize}
            eventResize={handleDropOrResize}
          />
        )}
      </SurfaceCard>

      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={editingEvent ? 'Editar evento no calendário' : 'Novo evento no calendário'}
        >
          <LiquidGlassSurface variant="modal" className="w-full max-w-lg p-6">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
              <h2 className="text-lg font-semibold text-[var(--sinapse-text-primary)]">
                {editingEvent ? 'Editar bloco agendado' : 'Agendar no calendário'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setEditingEvent(null);
                }}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10"
                aria-label="Fechar modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={onSubmit} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-medium text-zinc-300">Título</label>
                <input
                  {...form.register('title')}
                  placeholder="Ex.: Simulado FGV ou Revisão de Atos"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2 text-sm text-white outline-none focus:border-[#B8A6FF]"
                />
                {form.formState.errors.title ? (
                  <p className="mt-1 text-xs text-rose-400">
                    {form.formState.errors.title.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-300">Disciplina (opcional)</label>
                <select
                  {...form.register('subjectId')}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#B8A6FF]"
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
                  <label className="text-xs font-medium text-zinc-300">Início</label>
                  <input
                    type="datetime-local"
                    {...form.register('startsAtLocal')}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#B8A6FF]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-300">Término</label>
                  <input
                    type="datetime-local"
                    {...form.register('endsAtLocal')}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#B8A6FF]"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowMoreOptions((prev) => !prev)}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-zinc-300 hover:bg-white/[0.06]"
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
                  <label className="text-xs font-medium text-zinc-300">Tipo de evento</label>
                  <select
                    {...form.register('eventType')}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#B8A6FF]"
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
                    <label className="text-xs font-medium text-zinc-300">Recorrência</label>
                    <select
                      {...form.register('rruleFreq')}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#B8A6FF]"
                    >
                      <option value="NONE">Evento único</option>
                      <option value="DAILY">Diário (14 dias)</option>
                      <option value="WEEKLY">Semanal (8 semanas)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-zinc-300">Lembrete (min antes)</label>
                    <input
                      type="number"
                      min={0}
                      max={1440}
                      {...form.register('reminderMinutes')}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#B8A6FF]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-zinc-300">Observações</label>
                  <textarea
                    rows={2}
                    {...form.register('description')}
                    placeholder="Capítulos, tópicos ou caderno de questões alvo..."
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#B8A6FF]"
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
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#86EFAC]/30 bg-[#86EFAC]/10 px-3 py-2 text-xs font-medium text-[#86EFAC]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {editingEvent.isCompleted ? 'Reabrir' : 'Concluir'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(editingEvent.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Excluir
                    </button>
                  </div>
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  className="rounded-xl bg-[#B8A6FF] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#c5b6ff]"
                >
                  {editingEvent ? 'Salvar alterações' : 'Agendar bloco'}
                </button>
              </div>
            </form>
          </LiquidGlassSurface>
        </div>
      ) : null}
    </div>
  );
}
