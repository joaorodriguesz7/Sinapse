import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus, Check, Clock, RotateCcw, Settings2, SkipForward } from 'lucide-react';
import { Badge, EmptyState, LiquidGlassSurface, Skeleton, SurfaceCard } from '@sinapse/ui';
import { useAuth } from '@/contexts/AuthContext';
import {
  completeReview,
  createReview,
  fetchReviewSummary,
  listReviews,
  rescheduleReview,
  skipReview,
  updateReviewIntervals,
} from '@/services/reviews.service';
import { listSubjects } from '@/services/subjects.service';

type TabKey = 'pending' | 'overdue' | 'completed';

export function ReviewsPage() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<TabKey>('pending');
  const [intervalsDraft, setIntervalsDraft] = useState('1, 7, 15, 30, 60');
  const [showIntervalsEditor, setShowIntervalsEditor] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);
  const [subjectId, setSubjectId] = useState('');
  const [intervalDays, setIntervalDays] = useState(1);
  const [notes, setNotes] = useState('');

  const { data: reviews = [], isLoading } = useQuery({
    queryKey: ['reviews', isAuthenticated],
    queryFn: () => listReviews(isAuthenticated),
  });

  const { data: summary } = useQuery({
    queryKey: ['reviews-summary', isAuthenticated],
    queryFn: () => fetchReviewSummary(isAuthenticated),
  });

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects', isAuthenticated],
    queryFn: () => listSubjects(isAuthenticated),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['reviews'] });
    void queryClient.invalidateQueries({ queryKey: ['reviews-summary'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
  };

  const completeMutation = useMutation({
    mutationFn: (args: { id: string; difficulty: number }) =>
      completeReview(isAuthenticated, args.id, { difficulty: args.difficulty }),
    onSuccess: invalidate,
  });

  const skipMutation = useMutation({
    mutationFn: (id: string) => skipReview(isAuthenticated, id),
    onSuccess: invalidate,
  });

  const rescheduleMutation = useMutation({
    mutationFn: (id: string) =>
      rescheduleReview(
        isAuthenticated,
        id,
        new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      ),
    onSuccess: invalidate,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createReview(isAuthenticated, {
        subjectId: subjectId || subjects[0]!.id,
        topicId: null,
        intervalDays,
        notes: notes || null,
      }),
    onSuccess: () => {
      invalidate();
      setNotes('');
    },
  });

  const intervalsMutation = useMutation({
    mutationFn: (nums: number[]) => updateReviewIntervals(isAuthenticated, nums),
    onSuccess: () => {
      invalidate();
      setShowIntervalsEditor(false);
    },
  });

  const filtered = useMemo(() => {
    if (activeTab === 'overdue') {
      return reviews.filter((r) => r.status === 'PENDING' && r.isOverdue);
    }
    if (activeTab === 'completed') {
      return reviews.filter((r) => r.status === 'COMPLETED' || r.status === 'SKIPPED');
    }
    return reviews.filter((r) => r.status === 'PENDING');
  }, [activeTab, reviews]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
            Reforço inteligente · Memória de longo prazo
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--sinapse-text-primary)] sm:text-3xl">
            Revisões espaçadas
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowManualForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B8A6FF] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#c5b6ff]"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            Agendar revisão
          </button>
          <button
            type="button"
            onClick={() => {
              setIntervalsDraft((summary?.intervalsDays ?? [1, 7, 15, 30, 60]).join(', '));
              setShowIntervalsEditor((v) => !v);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-[var(--sinapse-text-primary)] hover:bg-white/10"
          >
            <Settings2 className="h-3.5 w-3.5 text-[#B8A6FF]" />
            Intervalos: {(summary?.intervalsDays ?? [1, 7, 15, 30, 60]).map((d) => `${d}d`).join(' · ')}
          </button>
        </div>
      </div>

      {showIntervalsEditor ? (
        <LiquidGlassSurface variant="control" className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex-1">
            <p className="text-xs font-medium text-[var(--sinapse-text-primary)]">
              Personalizar intervalos de repetição (dias separados por vírgula)
            </p>
            <input
              value={intervalsDraft}
              onChange={(e) => setIntervalsDraft(e.target.value)}
              className="mt-1.5 w-full max-w-md rounded-xl border border-white/10 bg-black/30 px-3 py-1.5 text-sm text-white outline-none focus:border-[#B8A6FF]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              const parsed = intervalsDraft
                .split(',')
                .map((n) => Number.parseInt(n.trim(), 10))
                .filter((n) => Number.isFinite(n) && n >= 1 && n <= 365);
              if (parsed.length > 0) intervalsMutation.mutate(parsed);
            }}
            className="rounded-xl bg-[#B8A6FF] px-4 py-2 text-xs font-semibold text-[#09090B]"
          >
            Aplicar intervalos
          </button>
        </LiquidGlassSurface>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SurfaceCard className="p-4">
          <p className="text-xs text-zinc-400">Para hoje</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--sinapse-text-primary)]">
            {summary?.pendingToday ?? 0}
          </p>
        </SurfaceCard>
        <SurfaceCard className="p-4">
          <p className="text-xs text-zinc-400">Atrasadas</p>
          <p className="mt-1 text-2xl font-semibold text-rose-400">{summary?.overdue ?? 0}</p>
        </SurfaceCard>
        <SurfaceCard className="p-4">
          <p className="text-xs text-zinc-400">Próximos 7 dias</p>
          <p className="mt-1 text-2xl font-semibold text-[#B8A6FF]">
            {summary?.upcoming7Days ?? 0}
          </p>
        </SurfaceCard>
        <SurfaceCard className="p-4">
          <p className="text-xs text-zinc-400">Revisões concluídas</p>
          <p className="mt-1 text-2xl font-semibold text-[#86EFAC]">
            {summary?.completedTotal ?? 0}
          </p>
        </SurfaceCard>
      </div>

      {showManualForm ? (
        <SurfaceCard className="p-5">
          <h2 className="text-sm font-semibold text-[var(--sinapse-text-primary)]">
            Agendar revisão manual
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-4">
            <select
              value={subjectId || subjects[0]?.id || ''}
              onChange={(e) => setSubjectId(e.target.value)}
              className="rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-sm text-[var(--sinapse-text-primary)]"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={intervalDays}
              onChange={(e) => setIntervalDays(Number(e.target.value))}
              className="rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-sm text-[var(--sinapse-text-primary)]"
            >
              {(summary?.intervalsDays ?? [1, 7, 15, 30, 60]).map((d) => (
                <option key={d} value={d}>
                  Intervalo de {d === 1 ? '24 horas' : `${d} dias`}
                </option>
              ))}
            </select>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Foco ou tópicos da revisão..."
              className="rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-sm text-[var(--sinapse-text-primary)]"
            />
            <button
              type="button"
              disabled={subjects.length === 0}
              onClick={() => createMutation.mutate()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#B8A6FF] px-4 py-2 text-xs font-semibold text-[#09090B]"
            >
              <CalendarPlus className="h-4 w-4" />
              Adicionar revisão
            </button>
          </div>
        </SurfaceCard>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['pending', 'Pendentes'],
            ['overdue', 'Atrasadas'],
            ['completed', 'Histórico'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
              activeTab === key
                ? 'bg-[#B8A6FF] text-[#09090B]'
                : 'border border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<RotateCcw className="h-6 w-6" />}
            title={
              activeTab === 'overdue'
                ? 'Nenhuma revisão atrasada'
                : activeTab === 'completed'
                  ? 'Nenhuma revisão concluída ainda'
                  : 'Tudo em dia nas revisões'
            }
            description={
              activeTab === 'overdue'
                ? 'Suas revisões programadas estão em dia.'
                : 'Conclua um assunto em Disciplinas ou agende uma revisão manual para reforçar o conteúdo.'
            }
          />
        ) : (
          filtered.map((rev) => (
            <SurfaceCard
              key={rev.id}
              className="flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: rev.subjectColor }}
                  />
                  <span className="text-sm font-semibold text-[var(--sinapse-text-primary)]">
                    {rev.subjectName}
                  </span>
                  <Badge tone={rev.isOverdue ? 'warning' : 'accent'}>
                    {rev.intervalDays === 1 ? '24h' : `${rev.intervalDays}d`}
                  </Badge>
                  {rev.isOverdue ? <Badge tone="warning">Atrasada</Badge> : null}
                </div>
                <p className="text-xs text-zinc-300">
                  {rev.topicTitle ?? 'Revisão geral da disciplina'}
                </p>
                <p className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                  <Clock className="h-3.5 w-3.5" />
                  Vencimento: {new Date(rev.dueAt).toLocaleDateString('pt-BR')}
                  {rev.notes ? ` · ${rev.notes}` : ''}
                </p>
              </div>

              {rev.status === 'PENDING' ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] text-zinc-400">Dificuldade:</span>
                  {[1, 2, 3, 4].map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      title={diff === 4 ? 'Difícil (gera reforço em 24h)' : `Nível ${diff}`}
                      onClick={() => completeMutation.mutate({ id: rev.id, difficulty: diff })}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                        diff === 4
                          ? 'border border-amber-400/30 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20'
                          : 'border border-[#86EFAC]/30 bg-[#86EFAC]/10 text-[#86EFAC] hover:bg-[#86EFAC]/20'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                      {diff}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => rescheduleMutation.mutate(rev.id)}
                    className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/10"
                  >
                    +24h
                  </button>
                  <button
                    type="button"
                    onClick={() => skipMutation.mutate(rev.id)}
                    className="rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:bg-white/10"
                    aria-label="Pular revisão"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <Badge tone="success">
                  {rev.status === 'COMPLETED'
                    ? `Concluída (dificuldade ${rev.difficulty ?? '-'})`
                    : 'Pulada'}
                </Badge>
              )}
            </SurfaceCard>
          ))
        )}
      </div>
    </div>
  );
}
