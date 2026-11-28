import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CalendarClock,
  Flame,
  Info,
  Play,
  RotateCcw,
} from 'lucide-react';
import { formatHoursHuman, type DashboardPeriod } from '@sinapse/shared';
import {
  AnimatedCounter,
  MagneticButton,
  ProgressRing,
  Skeleton,
  SurfaceCard,
} from '@sinapse/ui';
import { PageTransition } from '@/components/PageTransition';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useDashboardData } from '@/hooks/useDashboardData';
import { useStudyProfile } from '@/hooks/useStudyProfile';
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
  const { isExamFocused, objectiveLabel } = useStudyProfile();

  return (
    <PageTransition>
      <div className="space-y-5">
        {!isAuthenticated ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--sinapse-accent)]/25 bg-[var(--sinapse-accent-soft)] px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2.5 text-[var(--sinapse-text-primary)]">
              <Info className="h-4 w-4 shrink-0 text-[var(--sinapse-accent)]" />
              <span>
                Você está explorando o modo demonstração com exemplos prontos. Entre para salvar seu
                progresso na nuvem.
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/entrar"
                className="font-semibold text-[var(--sinapse-text-primary)] underline-offset-4 hover:underline"
              >
                Entrar ou criar conta
              </Link>
            </div>
          </div>
        ) : null}

        {/* Cabeçalho calmo */}
        <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[var(--sinapse-text-secondary)]">
              {objectiveLabel}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              {isAuthenticated && user
                ? `Olá, ${user.name}`
                : profile
                  ? `Olá, ${profile.payload.studentName}`
                  : 'Seu dia de estudos'}
            </h1>
          </div>

          <Link
            to="/app/planejamento"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--sinapse-text-secondary)] transition-colors hover:text-[var(--sinapse-text-primary)]"
          >
            Abrir planejamento semanal
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Estado de Carregamento (Skeleton) */}
        {isLoading || !data ? (
          <div className="grid gap-4 md:grid-cols-12">
            <Skeleton className="h-44 md:col-span-5" />
            <Skeleton className="h-44 md:col-span-4" />
            <Skeleton className="h-44 md:col-span-3" />
            <Skeleton className="h-72 md:col-span-7" />
            <Skeleton className="h-72 md:col-span-5" />
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35 }}
            className="grid gap-4 md:grid-cols-12"
          >
            {/* Card 1: Foco de Hoje + Meta Diária + CTA Principal */}
            <SurfaceCard
              elevated
              padding="md"
              className="flex flex-col justify-between gap-4 md:col-span-5"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[var(--sinapse-text-secondary)]">
                    Horas líquidas hoje
                  </p>
                  <div className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums text-[var(--sinapse-text-primary)]">
                    <AnimatedCounter
                      value={data.kpis.netHoursToday}
                      formatter={(v) => formatHoursHuman(v)}
                    />
                  </div>
                  <p className="mt-1 text-xs text-[var(--sinapse-text-secondary)]">
                    Meta de hoje:{' '}
                    <span className="font-mono">{formatHoursHuman(data.kpis.dailyGoalHours)}</span>
                  </p>
                </div>

                <ProgressRing
                  progress={data.kpis.dailyGoalProgressPercent}
                  size={80}
                  strokeWidth={6}
                  label={`${data.kpis.dailyGoalProgressPercent}%`}
                  sublabel="diária"
                />
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-[var(--sinapse-border)] pt-3">
                <span className="text-xs text-[var(--sinapse-text-secondary)]">
                  Pronto para começar o próximo bloco?
                </span>
                <MagneticButton size="sm" variant="primary" onClick={() => openQuickSession()}>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Iniciar sessão rápida
                </MagneticButton>
              </div>
            </SurfaceCard>

            {/* Card 2: Progresso Semanal + Constância */}
            <SurfaceCard padding="md" className="flex flex-col justify-between gap-4 md:col-span-4">
              <div className="flex items-start justify-between gap-2">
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

                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 text-xs font-medium text-amber-200">
                  <Flame className="h-3.5 w-3.5 text-amber-300" />
                  <span className="font-mono tabular-nums">{data.kpis.streakDays}d</span>
                </span>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-[var(--sinapse-text-secondary)]">
                    Meta semanal ({data.kpis.weeklyGoalHours}h)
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

            {/* Card 3: Contextual (Prova quando existir / Revisões pendentes caso contrário) */}
            <SurfaceCard
              elevated
              padding="md"
              className="flex flex-col justify-between gap-3 md:col-span-3"
            >
              {data.examCountdown && (isExamFocused || data.examCountdown.daysRemaining > 0) ? (
                <>
                  <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[var(--sinapse-accent)]">
                    <CalendarClock className="h-3.5 w-3.5" />
                    Contagem regressiva
                  </span>
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold">{data.examCountdown.title}</h3>
                      <p className="truncate text-xs text-[var(--sinapse-text-secondary)]">
                        {data.examCountdown.institution ?? 'Data confirmada'}
                      </p>
                    </div>
                    <div className="shrink-0 rounded-xl border border-[var(--sinapse-accent)]/30 bg-[var(--sinapse-accent-soft)] px-3 py-1.5 text-center">
                      <p className="font-mono text-xl font-semibold tabular-nums text-[var(--sinapse-text-primary)]">
                        {data.examCountdown.daysRemaining}
                      </p>
                      <p className="text-[10px] uppercase tracking-wider text-[var(--sinapse-accent)]">
                        dias
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[var(--sinapse-accent)]">
                    <RotateCcw className="h-3.5 w-3.5" />
                    Revisões programadas
                  </span>
                  <div>
                    <p className="font-mono text-2xl font-semibold tabular-nums">
                      {data.upcomingReviews.length}
                    </p>
                    <p className="text-xs text-[var(--sinapse-text-secondary)]">
                      próximas na sua fila de revisão
                    </p>
                  </div>
                </>
              )}

              <Link
                to="/app/revisoes"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sinapse-accent)] hover:underline"
              >
                Ver fila de revisões
                <ArrowRight className="h-3 w-3" />
              </Link>
            </SurfaceCard>

            {/* Card 4: Planejamento do Dia */}
            <div className="md:col-span-7">
              <DailyPlanCard tasks={data.dailyPlan} />
            </div>

            {/* Card 5: Próximas Revisões */}
            <div className="md:col-span-5">
              <UpcomingReviewsCard reviews={data.upcomingReviews} />
            </div>

            {/* Card 6: Evolução Resumida + Acesso ao Desempenho Completo */}
            <SurfaceCard padding="md" className="md:col-span-12">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold tracking-tight">
                    Evolução dos estudos
                  </h2>
                  <p className="text-xs text-[var(--sinapse-text-secondary)]">
                    Horas líquidas comparadas à sua meta no período
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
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
                            ? 'bg-[var(--sinapse-accent)] font-semibold text-[#09090B] shadow-sm'
                            : 'text-[var(--sinapse-text-secondary)] hover:text-[var(--sinapse-text-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <Link
                    to="/app/desempenho"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sinapse-accent)] hover:underline"
                  >
                    Ver estatísticas completas
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
              <StudyTrendChart data={data.trendSeries} />
            </SurfaceCard>
          </motion.div>
        )}
      </div>
    </PageTransition>
  );
}
