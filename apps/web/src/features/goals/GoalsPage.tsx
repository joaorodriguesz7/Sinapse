import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Flame, Plus, Target, Trash2, Trophy, X } from 'lucide-react';
import {
  createGoalInputSchema,
  type GoalMetricType,
  type GoalPeriodType,
} from '@sinapse/shared';
import type { z } from 'zod';
import {
  Badge,
  LiquidGlassSurface,
  MagneticButton,
  ProgressRing,
  Skeleton,
  SurfaceCard,
} from '@sinapse/ui';
import { PageTransition } from '@/components/PageTransition';
import { useAuth } from '@/contexts/AuthContext';
import { createGoal, deleteGoal, listGoals, updateGoal } from '@/services/goals.service';
import { listSubjects } from '@/services/subjects.service';

const PERIOD_LABELS: Record<GoalPeriodType, string> = {
  DAILY: 'Diária',
  WEEKLY: 'Semanal',
  MONTHLY: 'Mensal',
  CUSTOM: 'Personalizada',
};

const METRIC_LABELS: Record<GoalMetricType, { label: string; unit: string }> = {
  NET_HOURS: { label: 'Horas líquidas', unit: 'h' },
  QUESTIONS_COUNT: { label: 'Questões resolvidas', unit: 'q.' },
  ACCURACY_PERCENT: { label: 'Percentual de acertos', unit: '%' },
  TOPIC_COMPLETION: { label: 'Conclusão do edital', unit: '%' },
};

export function GoalsPage({ embedded = false }: { embedded?: boolean }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [periodFilter, setPeriodFilter] = useState<'ALL' | GoalPeriodType | 'SUBJECT'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const { data: goals = [], isLoading } = useQuery({
    queryKey: ['goals', isAuthenticated ? 'live' : 'demo'],
    queryFn: () => listGoals(isAuthenticated),
  });

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects', isAuthenticated ? 'live' : 'demo'],
    queryFn: () => listSubjects(isAuthenticated),
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['goals'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
  };

  type GoalFormInput = z.input<typeof createGoalInputSchema>;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GoalFormInput>({
    resolver: zodResolver(createGoalInputSchema),
    defaultValues: {
      title: '',
      subjectId: null,
      periodType: 'WEEKLY',
      metricType: 'NET_HOURS',
      targetValue: 20,
    },
  });

  const onSubmitGoal = async (values: GoalFormInput) => {
    const parsed = createGoalInputSchema.parse({
      ...values,
      subjectId: values.subjectId || null,
    });
    await createGoal(isAuthenticated, parsed);
    reset();
    setModalOpen(false);
    await invalidate();
  };

  const toggleCompletedMutation = useMutation({
    mutationFn: ({ id, isCompleted }: { id: string; isCompleted: boolean }) =>
      updateGoal(isAuthenticated, id, { isCompleted }),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteGoal(isAuthenticated, id),
    onSuccess: invalidate,
  });

  const filtered = goals.filter((g) => {
    if (periodFilter === 'ALL') return true;
    if (periodFilter === 'SUBJECT') return Boolean(g.subjectId);
    return g.periodType === periodFilter;
  });

  const activeGoals = filtered.filter((g) => !g.isCompleted);
  const completedHistory = filtered.filter((g) => g.isCompleted);

  const content = (
    <>
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          {!embedded ? (
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[var(--sinapse-text-secondary)]">
                Consistência &amp; Objetivos
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
                Metas de Estudo
              </h1>
            </div>
          ) : (
            <div>
              <h2 className="text-base font-semibold text-[var(--sinapse-text-primary)]">
                Metas de Estudo
              </h2>
              <p className="text-xs text-[var(--sinapse-text-secondary)]">
                Acompanhe suas metas diárias, semanais e de conteúdo em tempo real.
              </p>
            </div>
          )}

          <MagneticButton size="sm" variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Nova meta
          </MagneticButton>
        </div>

        {/* Faixa de Consistência & Gamificação Discreta */}
        <div className="grid gap-4 sm:grid-cols-3">
          <SurfaceCard elevated padding="md" className="flex items-center justify-between">
            <div>
              <p className="text-xs text-[var(--sinapse-text-secondary)]">Metas ativas</p>
              <p className="mt-1 font-mono text-2xl font-semibold">{activeGoals.length}</p>
            </div>
            <Target className="h-5 w-5 text-[var(--sinapse-accent)]" />
          </SurfaceCard>

          <SurfaceCard padding="md" className="flex items-center justify-between">
            <div>
              <p className="text-xs text-[var(--sinapse-text-secondary)]">Metas cumpridas</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[var(--sinapse-success)]">
                {completedHistory.length}
              </p>
            </div>
            <Trophy className="h-5 w-5 text-[var(--sinapse-success)]" />
          </SurfaceCard>

          <SurfaceCard padding="md" className="flex items-center justify-between">
            <div>
              <p className="text-xs text-[var(--sinapse-text-secondary)]">Ritmo de estudo</p>
              <p className="mt-1 text-sm font-semibold">Consistência contínua</p>
            </div>
            <Flame className="h-5 w-5 text-amber-300" />
          </SurfaceCard>
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'ALL', label: 'Todas' },
              { id: 'DAILY', label: 'Diárias' },
              { id: 'WEEKLY', label: 'Semanais' },
              { id: 'MONTHLY', label: 'Mensais' },
              { id: 'SUBJECT', label: 'Por disciplina' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setPeriodFilter(f.id)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                periodFilter === f.id
                  ? 'border-[var(--sinapse-accent)] bg-[var(--sinapse-accent)] text-[#09090B] font-semibold'
                  : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] text-[var(--sinapse-text-secondary)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Metas em andamento */}
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-36" />
            <Skeleton className="h-36" />
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {activeGoals.map((goal) => {
                const metric = METRIC_LABELS[goal.metricType];
                return (
                  <SurfaceCard key={goal.id} elevated padding="md" className="flex items-center justify-between gap-4">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="accent">{PERIOD_LABELS[goal.periodType]}</Badge>
                        {goal.subjectName ? (
                          <Badge tone="neutral">{goal.subjectName}</Badge>
                        ) : null}
                      </div>
                      <h2 className="truncate text-base font-semibold">{goal.title}</h2>
                      <p className="text-xs text-[var(--sinapse-text-secondary)]">
                        {metric.label}:{' '}
                        <strong className="font-mono text-[var(--sinapse-text-primary)]">
                          {goal.currentValue}
                          {metric.unit}
                        </strong>{' '}
                        de {goal.targetValue}
                        {metric.unit}
                      </p>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            toggleCompletedMutation.mutate({ id: goal.id, isCompleted: true })
                          }
                          className="cursor-pointer text-xs font-medium text-[var(--sinapse-success)] hover:underline"
                        >
                          Marcar cumprida
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(goal.id)}
                          aria-label={`Excluir meta ${goal.title}`}
                          className="cursor-pointer text-xs text-[var(--sinapse-text-muted)] hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <ProgressRing
                      progress={goal.progressPercent}
                      size={78}
                      strokeWidth={6}
                      label={`${goal.progressPercent}%`}
                    />
                  </SurfaceCard>
                );
              })}
            </div>

            {/* Histórico de Metas Cumpridas */}
            {completedHistory.length > 0 ? (
              <SurfaceCard padding="md" className="space-y-3">
                <h2 className="text-sm font-semibold">Histórico de metas cumpridas</h2>
                <div className="space-y-2">
                  {completedHistory.map((goal) => {
                    const metric = METRIC_LABELS[goal.metricType];
                    return (
                      <div
                        key={goal.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--sinapse-success)]/20 bg-[var(--sinapse-success-soft)]/35 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--sinapse-success)]" />
                          <span className="truncate font-semibold text-[var(--sinapse-text-primary)]">
                            {goal.title}
                          </span>
                          <Badge tone="neutral">{PERIOD_LABELS[goal.periodType]}</Badge>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-[var(--sinapse-success)]">
                            {goal.currentValue}
                            {metric.unit} / {goal.targetValue}
                            {metric.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteMutation.mutate(goal.id)}
                            className="cursor-pointer text-[var(--sinapse-text-muted)] hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </SurfaceCard>
            ) : null}
          </>
        )}
      </div>

      {/* Modal Liquid Glass: Nova Meta */}
      <AnimatePresence>
        {modalOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              className="w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <LiquidGlassSurface variant="modal" className="p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Nova meta de estudo</h2>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-full p-1 text-[var(--sinapse-text-secondary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={(e) => void handleSubmit(onSubmitGoal)(e)} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                      Título da meta
                    </label>
                    <input
                      {...register('title')}
                      placeholder="Ex.: Fechar 25h líquidas na semana"
                      className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--sinapse-text-primary)]"
                    />
                    {errors.title ? (
                      <p className="mt-1 text-xs text-rose-400">{errors.title.message}</p>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                        Período
                      </label>
                      <select
                        {...register('periodType')}
                        className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)]"
                      >
                        <option value="DAILY">Diária</option>
                        <option value="WEEKLY">Semanal</option>
                        <option value="MONTHLY">Mensal</option>
                        <option value="CUSTOM">Personalizada</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                        Métrica
                      </label>
                      <select
                        {...register('metricType')}
                        className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)]"
                      >
                        <option value="NET_HOURS">Horas líquidas</option>
                        <option value="QUESTIONS_COUNT">Questões</option>
                        <option value="ACCURACY_PERCENT">% de acertos</option>
                        <option value="TOPIC_COMPLETION">% do edital</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                        Valor alvo
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        {...register('targetValue', { valueAsNumber: true })}
                        className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                        Disciplina (opcional)
                      </label>
                      <select
                        {...register('subjectId')}
                        className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)]"
                      >
                        <option value="">Todas</option>
                        {subjects.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <MagneticButton variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
                      Cancelar
                    </MagneticButton>
                    <MagneticButton type="submit" variant="primary" size="sm" disabled={isSubmitting}>
                      Criar meta
                    </MagneticButton>
                  </div>
                </form>
              </LiquidGlassSurface>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );

  return embedded ? content : <PageTransition>{content}</PageTransition>;
}
