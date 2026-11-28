import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Flame,
  Info,
  Play,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  formatHoursHuman,
  formatPercentage,
  type DashboardPeriod,
} from '@sinapse/shared';
import {
  AnimatedCounter,
  Badge,
  MagneticButton,
  ProgressRing,
  Skeleton,
  SurfaceCard,
} from '@sinapse/ui';
import { PageTransition } from '@/components/PageTransition';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useDashboardData } from '@/hooks/useDashboardData';
import { DailyPlanCard } from './DailyPlanCard';
import { StudyTrendChart } from './StudyTrendChart';
import { UpcomingReviewsCard } from './UpcomingReviewsCard';

const PERIOD_OPTIONS: Array<{ value: DashboardPeriod; label: string }> = [
  { value: 'today', label: 'Hoje' },
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: '90d', label: '90 dias' },
];

export function DashboardPage() {
  const [period, setPeriod] = useState<DashboardPeriod>('7d');
  const { data, isLoading } = useDashboardData(period);
  const { user, isAuthenticated } = useAuth();
  const { openQuickSession, profile } = useWorkspace();

  return (
    <PageTransition>
      <div className="space-y-4">
        {/* Banner Explícito de Dados Demonstrativos (quando visitante) */}
        {!data || data.isDemo ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--sinapse-accent)]/25 bg-[var(--sinapse-accent-soft)] px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2.5 text-[var(--sinapse-text-primary)]">
              <Info className="h-4 w-4 shrink-0 text-[var(--sinapse-accent)]" />
              <span>
                <strong>Modo demonstração:</strong> os indicadores abaixo usam dados demonstrativos
                identificados (origem:{' '}
                <code className="font-mono">{data?.dataSource ?? 'carregando'}</code>) e já
                refletem metas, disciplinas e prova do seu Onboarding.
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/entrar"
                className="font-semibold text-[var(--sinapse-text-primary)] underline-offset-4 hover:underline"
              >
                Entrar / Salvar na nuvem
              </Link>
              <Link
                to="/onboarding"
                className="font-medium text-[var(--sinapse-accent)] underline-offset-4 hover:underline"
              >
                {profile ? 'Ajustar perfil' : 'Personalizar com Onboarding'}
              </Link>
            </div>
          </div>
        ) : null}

        {/* Cabeçalho do Dashboard + Filtros de Período + Ação Rápida */}
        <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[var(--sinapse-text-secondary)]">
              Visão Geral · {data?.timezone ?? 'America/Sao_Paulo'}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              {isAuthenticated && user
                ? `Olá, ${user.name}`
                : profile
                  ? `Olá, ${profile.payload.studentName}`
                  : 'Central de Estudos'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Filtro de período"
              className="inline-flex rounded-full border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] p-1"
            >
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPeriod(opt.value)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-all ${
                    period === opt.value
                      ? 'bg-[var(--sinapse-accent)] text-[#09090B] font-semibold shadow-sm'
                      : 'text-[var(--sinapse-text-secondary)] hover:text-[var(--sinapse-text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <MagneticButton size="sm" variant="primary" onClick={() => openQuickSession()}>
              <Play className="h-3.5 w-3.5 fill-current" />
              Iniciar sessão rápida
            </MagneticButton>
          </div>
        </div>

        {/* Estado de Carregamento (Skeleton) */}
        {isLoading || !data ? (
          <div className="grid gap-4 md:grid-cols-12">
            <Skeleton className="h-44 md:col-span-4" />
            <Skeleton className="h-44 md:col-span-4" />
            <Skeleton className="h-44 md:col-span-4" />
            <Skeleton className="h-72 md:col-span-8" />
            <Skeleton className="h-72 md:col-span-4" />
          </div>
        ) : (
          /* Bento Grid Responsivo */
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35 }}
            className="grid gap-4 md:grid-cols-12"
          >
            {/* Card 1: Horas líquidas hoje + Meta Diária */}
            <SurfaceCard elevated padding="md" className="md:col-span-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[var(--sinapse-text-secondary)]">
                  Horas líquidas hoje
                </p>
                <div className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-[var(--sinapse-text-primary)]">
                  <AnimatedCounter
                    value={data.kpis.netHoursToday}
                    formatter={(v) => formatHoursHuman(v)}
                  />
                </div>
                <p className="mt-1.5 text-xs text-[var(--sinapse-text-secondary)]">
                  Meta diária: <span className="font-mono">{formatHoursHuman(data.kpis.dailyGoalHours)}</span>
                </p>
                <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-[var(--sinapse-success-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--sinapse-success)]">
                  <TrendingUp className="h-3 w-3" />+{data.kpis.previousPeriodHoursDeltaPercent}% vs período anterior
                </span>
              </div>
              <ProgressRing
                progress={data.kpis.dailyGoalProgressPercent}
                size={82}
                strokeWidth={6}
                label={`${data.kpis.dailyGoalProgressPercent}%`}
                sublabel="diária"
              />
            </SurfaceCard>

            {/* Card 2: Semana & Mês + Meta Semanal */}
            <SurfaceCard padding="md" className="md:col-span-4 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-[var(--sinapse-text-secondary)]">
                    Horas na semana
                  </p>
                  <p className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums">
                    <AnimatedCounter
                      value={data.kpis.netHoursWeek}
                      formatter={(v) => `${v.toFixed(1).replace('.', ',')}h`}
                    />
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[var(--sinapse-text-secondary)]">No mês</p>
                  <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[var(--sinapse-accent)]">
                    {data.kpis.netHoursMonth.toFixed(1).replace('.', ',')}h
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-[var(--sinapse-text-secondary)]">
                    Progresso semanal ({data.kpis.weeklyGoalHours}h)
                  </span>
                  <span className="font-mono font-semibold text-[var(--sinapse-success)]">
                    {data.kpis.weeklyGoalProgressPercent}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--sinapse-bg-surface)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#B8A6FF] to-[#86EFAC] transition-all duration-500"
                    style={{ width: `${data.kpis.weeklyGoalProgressPercent}%` }}
                  />
                </div>
              </div>
            </SurfaceCard>

            {/* Card 3: Sequência + Questões + Acertos */}
            <SurfaceCard padding="md" className="md:col-span-4 grid grid-cols-2 gap-3">
              <div className="flex flex-col justify-between rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)]/70 p-3.5">
                <div className="flex items-center justify-between text-xs text-[var(--sinapse-text-secondary)]">
                  <span>Sequência</span>
                  <Flame className="h-4 w-4 text-amber-300" />
                </div>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
                  <AnimatedCounter value={data.kpis.streakDays} />{' '}
                  <span className="text-xs font-normal text-[var(--sinapse-text-secondary)]">dias</span>
                </p>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)]/70 p-3.5">
                <div className="flex items-center justify-between text-xs text-[var(--sinapse-text-secondary)]">
                  <span>Acertos</span>
                  <CheckCircle2 className="h-4 w-4 text-[var(--sinapse-success)]" />
                </div>
                <div>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                    {formatPercentage(data.kpis.accuracyPercent, 1)}
                  </p>
                  <p className="text-[11px] text-[var(--sinapse-success)]">
                    +{data.kpis.previousPeriodAccuracyDeltaPoints} pp · {data.kpis.totalQuestionsSolved} q.
                  </p>
                </div>
              </div>
            </SurfaceCard>

            {/* Card 4: Gráfico Principal de Evolução */}
            <SurfaceCard padding="md" className="md:col-span-8">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold tracking-tight">
                    Evolução de horas líquidas vs planejado
                  </h2>
                  <p className="text-xs text-[var(--sinapse-text-secondary)]">
                    Comparativo no recorte selecionado ({PERIOD_OPTIONS.find((p) => p.value === period)?.label})
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-[var(--sinapse-text-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[var(--sinapse-accent)]" />
                    Realizado
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-3 bg-[var(--sinapse-border-strong)]" />
                    Planejado
                  </span>
                </div>
              </div>
              <StudyTrendChart data={data.trendSeries} />
            </SurfaceCard>

            {/* Card 5: Contagem Regressiva + Melhor e Pior Disciplina */}
            <div className="md:col-span-4 flex flex-col gap-4">
              <SurfaceCard elevated padding="md">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[var(--sinapse-accent)]">
                      <CalendarClock className="h-3.5 w-3.5" />
                      Contagem regressiva
                    </span>
                    <h3 className="mt-1.5 text-sm font-semibold">
                      {data.examCountdown?.title ?? 'Nenhuma prova configurada'}
                    </h3>
                    <p className="text-xs text-[var(--sinapse-text-secondary)]">
                      {data.examCountdown?.institution ?? 'Defina uma data no Onboarding ou Calendário'}
                    </p>
                  </div>
                  {data.examCountdown ? (
                    <div className="rounded-2xl border border-[var(--sinapse-accent)]/30 bg-[var(--sinapse-accent-soft)] px-3.5 py-2 text-center">
                      <p className="font-mono text-2xl font-semibold tabular-nums text-[var(--sinapse-text-primary)]">
                        {data.examCountdown.daysRemaining}
                      </p>
                      <p className="text-[10px] uppercase tracking-wider text-[var(--sinapse-accent)]">
                        dias
                      </p>
                    </div>
                  ) : null}
                </div>
              </SurfaceCard>

              <SurfaceCard padding="md" className="flex-1 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--sinapse-text-primary)]">
                    Desempenho por disciplina
                  </span>
                  <Target className="h-4 w-4 text-[var(--sinapse-text-secondary)]" />
                </div>

                <div className="rounded-xl border border-[var(--sinapse-success)]/25 bg-[var(--sinapse-success-soft)]/60 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--sinapse-success)]">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      Melhor desempenho
                    </span>
                    <span className="font-mono font-semibold text-[var(--sinapse-text-primary)]">
                      {data.bestSubject ? `${data.bestSubject.accuracyPercent}%` : '—'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[var(--sinapse-text-primary)]">
                    {data.bestSubject?.name ?? 'Cadastre disciplinas para comparar'}
                  </p>
                </div>

                <div className="rounded-xl border border-amber-400/25 bg-amber-400/10 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-medium text-amber-300">
                      <ArrowDownRight className="h-3.5 w-3.5" />
                      Requer atenção
                    </span>
                    <span className="font-mono font-semibold text-[var(--sinapse-text-primary)]">
                      {data.worstSubject ? `${data.worstSubject.accuracyPercent}%` : '—'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[var(--sinapse-text-primary)]">
                    {data.worstSubject?.name ?? 'Sem dados suficientes'}
                  </p>
                </div>
              </SurfaceCard>
            </div>

            {/* Card 6: Planejamento do Dia */}
            <div className="md:col-span-7">
              <DailyPlanCard tasks={data.dailyPlan} />
            </div>

            {/* Card 7: Próximas Revisões */}
            <div className="md:col-span-5">
              <UpcomingReviewsCard reviews={data.upcomingReviews} />
            </div>

            {/* Card 8: Resumo das Disciplinas + Chamada Rápida */}
            <SurfaceCard padding="md" className="md:col-span-12">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold">Panorama das disciplinas</h3>
                  <p className="text-xs text-[var(--sinapse-text-secondary)]">
                    Horas acumuladas, questões e avanço no edital no período selecionado
                  </p>
                </div>
                <Badge tone="neutral">
                  <Sparkles className="h-3 w-3 text-[var(--sinapse-accent)]" />
                  {data.subjectsBreakdown.length} disciplinas ativas
                </Badge>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {data.subjectsBreakdown.map((subj) => (
                  <div
                    key={subj.id}
                    className="rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)]/65 p-3.5"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: subj.color }}
                      />
                      <p className="truncate text-xs font-semibold text-[var(--sinapse-text-primary)]">
                        {subj.name}
                      </p>
                    </div>
                    <div className="mt-3 flex items-baseline justify-between font-mono text-xs">
                      <span className="text-base font-semibold text-[var(--sinapse-text-primary)]">
                        {subj.netHours.toFixed(1)}h
                      </span>
                      <span className="text-[var(--sinapse-success)]">{subj.accuracyPercent}%</span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--sinapse-bg-canvas)]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${subj.completionPercent}%`,
                          backgroundColor: subj.color,
                        }}
                      />
                    </div>
                    <p className="mt-1.5 text-[10px] text-[var(--sinapse-text-muted)]">
                      Edital: {subj.completionPercent}% · {subj.questionsSolved} questões
                    </p>
                  </div>
                ))}
              </div>
            </SurfaceCard>
          </motion.div>
        )}
      </div>
    </PageTransition>
  );
}
