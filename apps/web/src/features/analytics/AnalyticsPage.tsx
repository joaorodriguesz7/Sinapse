import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { AnalyticsPeriod } from '@sinapse/shared';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Download,
  Flame,
  Gauge,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  Badge,
  EmptyState,
  LiquidGlassSurface,
  MagneticButton,
  Skeleton,
  SurfaceCard,
} from '@sinapse/ui';
import { useAuth } from '@/contexts/AuthContext';
import { downloadAnalyticsFile, fetchAnalytics } from '@/services/analytics.service';

const PERIODS: Array<{ value: AnalyticsPeriod; label: string }> = [
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: '90d', label: '90 dias' },
  { value: 'all', label: 'Tudo' },
];

const HEATMAP_LEVEL_CLASSES: Record<number, string> = {
  0: 'bg-[var(--sinapse-bg-surface)] border-[var(--sinapse-border)]',
  1: 'bg-[#B8A6FF]/25 border-[#B8A6FF]/35',
  2: 'bg-[#B8A6FF]/50 border-[#B8A6FF]/55',
  3: 'bg-[#B8A6FF]/80 border-[#B8A6FF]/85',
  4: 'bg-[var(--sinapse-success)] border-[var(--sinapse-success)]',
};

const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'var(--sinapse-bg-surface)',
  borderColor: 'var(--sinapse-border-strong)',
  borderRadius: '12px',
  color: 'var(--sinapse-text-primary)',
  fontSize: '12px',
};

export function AnalyticsPage({ embedded = false }: { embedded?: boolean }) {
  const { isAuthenticated } = useAuth();
  const [period, setPeriod] = useState<AnalyticsPeriod>('30d');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['analytics', isAuthenticated, period],
    queryFn: () => fetchAnalytics(isAuthenticated, period),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        {!embedded ? (
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--sinapse-text-secondary)]">
              Evolução &amp; Consistência
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--sinapse-text-primary)] sm:text-3xl">
              Desempenho e Relatórios
            </h1>
          </div>
        ) : (
          <div>
            <h2 className="text-base font-semibold text-[var(--sinapse-text-primary)]">
              Evolução e indicadores
            </h2>
            <p className="text-xs text-[var(--sinapse-text-secondary)]">
              Acompanhe consistência, horas acumuladas e aproveitamento
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] p-1">
            {PERIODS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setPeriod(p.value)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  period === p.value
                    ? 'bg-[var(--sinapse-accent)] font-semibold text-[#09090B]'
                    : 'text-[var(--sinapse-text-secondary)] hover:text-[var(--sinapse-text-primary)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {data ? (
            <div className="relative">
              <button
                type="button"
                aria-expanded={exportMenuOpen}
                onClick={() => setExportMenuOpen((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-3 py-2 text-xs font-medium text-[var(--sinapse-text-primary)] transition hover:border-[var(--sinapse-border-strong)]"
              >
                <Download className="h-3.5 w-3.5 text-[var(--sinapse-accent)]" />
                Exportar
                <ChevronDown className="h-3.5 w-3.5 text-[var(--sinapse-text-secondary)]" />
              </button>

              {exportMenuOpen ? (
                <LiquidGlassSurface
                  variant="modal"
                  className="absolute right-0 z-30 mt-2 w-44 rounded-2xl p-1.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      downloadAnalyticsFile(data, 'csv');
                      setExportMenuOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--sinapse-text-primary)] hover:bg-[var(--sinapse-accent-soft)]"
                  >
                    <Download className="h-3.5 w-3.5 text-[var(--sinapse-success)]" />
                    CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      downloadAnalyticsFile(data, 'json');
                      setExportMenuOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--sinapse-text-primary)] hover:bg-[var(--sinapse-accent-soft)]"
                  >
                    <Download className="h-3.5 w-3.5 text-[var(--sinapse-accent)]" />
                    JSON
                  </button>
                </LiquidGlassSurface>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-72 w-full" />
            <Skeleton className="h-72 w-full" />
          </div>
        </div>
      ) : isError || !data ? (
        <EmptyState
          variant="error"
          icon={<AlertTriangle className="h-5 w-5" />}
          title="Não foi possível carregar os relatórios"
          description="Tente atualizar novamente para calcular suas métricas do período."
          action={
            <MagneticButton size="sm" variant="subtle" onClick={() => void refetch()}>
              Tentar novamente
            </MagneticButton>
          }
        />
      ) : (
        <>
          {/* Indicadores de produtividade */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SurfaceCard className="p-4">
              <div className="flex items-center gap-2 text-xs text-[var(--sinapse-text-secondary)]">
                <Gauge className="h-4 w-4 text-[var(--sinapse-accent)]" />
                Média por sessão &amp; Ritmo
              </div>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--sinapse-text-primary)]">
                {data.productivityIndicators.avgSessionMinutes} min
              </p>
              <p className="mt-1 text-xs text-[var(--sinapse-text-secondary)]">
                {data.productivityIndicators.questionsPerHour} questões / hora líquida
              </p>
            </SurfaceCard>

            <SurfaceCard className="p-4">
              <div className="flex items-center gap-2 text-xs text-[var(--sinapse-text-secondary)]">
                <Flame className="h-4 w-4 text-[var(--sinapse-warning)]" />
                Sequência de estudos
              </div>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--sinapse-text-primary)]">
                {data.productivityIndicators.currentStreakDays}d atuais
              </p>
              <p className="mt-1 text-xs text-[var(--sinapse-text-secondary)]">
                Recorde: {data.productivityIndicators.longestStreakDays} dias
              </p>
            </SurfaceCard>

            <SurfaceCard className="p-4">
              <div className="flex items-center gap-2 text-xs text-[var(--sinapse-text-secondary)]">
                <Target className="h-4 w-4 text-[var(--sinapse-success)]" />
                Planejado vs Realizado
              </div>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--sinapse-success)]">
                {data.plannedVsActual.adherencePct}%
              </p>
              <p className="mt-1 text-xs text-[var(--sinapse-text-secondary)]">
                {Math.round(data.plannedVsActual.actualMinutes / 60)}h de{' '}
                {Math.round(data.plannedVsActual.plannedMinutes / 60)}h planejadas
              </p>
            </SurfaceCard>

            <SurfaceCard className="p-4">
              <div className="flex items-center gap-2 text-xs text-[var(--sinapse-text-secondary)]">
                <Trophy className="h-4 w-4 text-[var(--sinapse-accent)]" />
                Erros superados
              </div>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--sinapse-text-primary)]">
                {data.productivityIndicators.resolvedMistakesRatePct}%
              </p>
              <p className="mt-1 text-xs text-[var(--sinapse-text-secondary)]">
                {data.productivityIndicators.totalNetHours}h líquidas no período
              </p>
            </SurfaceCard>
          </div>

          {/* Evolução + Disciplinas */}
          <div className="grid gap-6 lg:grid-cols-2">
            <SurfaceCard className="p-5">
              <h2 className="mb-3 text-sm font-semibold text-[var(--sinapse-text-primary)]">
                Evolução de horas líquidas (Realizado vs Meta diária)
              </h2>
              {data.hoursEvolution.every((p) => p.actualHours === 0) ? (
                <EmptyState
                  compact
                  icon={<TrendingUp className="h-5 w-5" />}
                  title="Sem horas registradas neste recorte"
                  description="Conclua sessões no cronômetro para acompanhar sua evolução diária."
                />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.hoursEvolution}>
                      <defs>
                        <linearGradient id="sinapseHoursGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#B8A6FF" stopOpacity={0.45} />
                          <stop offset="95%" stopColor="#B8A6FF" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="var(--sinapse-border)" strokeDasharray="3 3" />
                      <XAxis dataKey="label" stroke="var(--sinapse-text-secondary)" fontSize={11} />
                      <YAxis stroke="var(--sinapse-text-secondary)" fontSize={11} />
                      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                      <Area
                        type="monotone"
                        dataKey="actualHours"
                        name="Horas líquidas"
                        stroke="#B8A6FF"
                        fill="url(#sinapseHoursGrad)"
                        strokeWidth={2}
                      />
                      <Line
                        type="monotone"
                        dataKey="plannedHours"
                        name="Meta diária"
                        stroke="#86EFAC"
                        strokeDasharray="4 4"
                        dot={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SurfaceCard>

            <SurfaceCard className="p-5">
              <h2 className="mb-3 text-sm font-semibold text-[var(--sinapse-text-primary)]">
                Horas acumuladas por disciplina
              </h2>
              {data.hoursBySubject.length === 0 || data.hoursBySubject.every((s) => s.hours === 0) ? (
                <EmptyState
                  compact
                  icon={<BarChart3 className="h-5 w-5" />}
                  title="Nenhuma hora acumulada por disciplina"
                  description="Registre seu tempo de estudo para comparar a distribuição entre matérias."
                />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.hoursBySubject}>
                      <CartesianGrid stroke="var(--sinapse-border)" strokeDasharray="3 3" />
                      <XAxis dataKey="subjectName" stroke="var(--sinapse-text-secondary)" fontSize={11} />
                      <YAxis stroke="var(--sinapse-text-secondary)" fontSize={11} />
                      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                      <Bar dataKey="hours" name="Horas" radius={[8, 8, 0, 0]}>
                        {data.hoursBySubject.map((entry) => (
                          <Cell key={entry.subjectId} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SurfaceCard>
          </div>

          {/* Equilíbrio + Taxa de acertos */}
          <div className="grid gap-6 lg:grid-cols-2">
            <SurfaceCard className="p-5">
              <h2 className="mb-3 text-sm font-semibold text-[var(--sinapse-text-primary)]">
                Equilíbrio por disciplina
              </h2>
              {data.subjectRadar.length === 0 ? (
                <EmptyState
                  compact
                  icon={<Target className="h-5 w-5" />}
                  title="Cadastre disciplinas para comparar equilíbrio"
                  description="O gráfico compara acertos e domínio do conteúdo em cada disciplina."
                />
              ) : (
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={data.subjectRadar}>
                      <PolarGrid stroke="var(--sinapse-border-strong)" />
                      <PolarAngleAxis
                        dataKey="subjectName"
                        stroke="var(--sinapse-text-secondary)"
                        fontSize={10}
                      />
                      <Radar
                        name="Acertos %"
                        dataKey="accuracyPct"
                        stroke="#B8A6FF"
                        fill="#B8A6FF"
                        fillOpacity={0.35}
                      />
                      <Radar
                        name="Conteúdo %"
                        dataKey="masteryPct"
                        stroke="#86EFAC"
                        fill="#86EFAC"
                        fillOpacity={0.22}
                      />
                      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SurfaceCard>

            <SurfaceCard className="p-5">
              <h2 className="mb-3 text-sm font-semibold text-[var(--sinapse-text-primary)]">
                Evolução da taxa de acertos (%)
              </h2>
              {data.accuracyEvolution.length === 0 ? (
                <EmptyState
                  compact
                  icon={<CheckCircle2 className="h-5 w-5" />}
                  title="Nenhuma bateria de questões registrada"
                  description="Registre seus acertos na aba Questões para acompanhar sua evolução."
                />
              ) : (
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.accuracyEvolution}>
                      <CartesianGrid stroke="var(--sinapse-border)" strokeDasharray="3 3" />
                      <XAxis dataKey="label" stroke="var(--sinapse-text-secondary)" fontSize={11} />
                      <YAxis domain={[0, 100]} stroke="var(--sinapse-text-secondary)" fontSize={11} />
                      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                      <Line
                        type="monotone"
                        dataKey="accuracyPct"
                        name="Acertos %"
                        stroke="#86EFAC"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SurfaceCard>
          </div>

          {/* Constância + Distribuição por tipo + Metas cumpridas */}
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <SurfaceCard className="p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--sinapse-text-primary)]">
                  Constância diária (últimas 12 semanas)
                </h2>
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--sinapse-text-secondary)]">
                  <span>Menos</span>
                  {[0, 1, 2, 3, 4].map((lvl) => (
                    <span
                      key={lvl}
                      className={`h-3 w-3 rounded-[3px] border ${HEATMAP_LEVEL_CLASSES[lvl]}`}
                    />
                  ))}
                  <span>Mais</span>
                </div>
              </div>
              <div
                className="grid grid-flow-col grid-rows-7 gap-1.5 overflow-x-auto pb-1"
                aria-label="Heatmap de consistência diária"
              >
                {data.consistencyHeatmap.map((cell) => (
                  <div
                    key={cell.dateIso}
                    title={`${cell.dateIso}: ${cell.minutes} min líquidos`}
                    className={`h-4 w-4 rounded-[4px] border transition ${
                      HEATMAP_LEVEL_CLASSES[cell.level] ?? HEATMAP_LEVEL_CLASSES[0]
                    }`}
                  />
                ))}
              </div>
            </SurfaceCard>

            <div className="space-y-4">
              <SurfaceCard className="p-5">
                <h2 className="text-sm font-semibold text-[var(--sinapse-text-primary)]">
                  Distribuição por tipo de estudo
                </h2>
                {data.studyTypeDistribution.every((item) => item.minutes === 0) ? (
                  <p className="mt-2 text-xs text-[var(--sinapse-text-secondary)]">
                    As proporções entre teoria, questões e revisão aparecerão após suas sessões.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {data.studyTypeDistribution.map((item) => (
                      <div key={item.studyType} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[var(--sinapse-text-primary)]">{item.label}</span>
                          <span className="font-mono text-[var(--sinapse-text-secondary)]">
                            {item.minutes} min ({item.percentage}%)
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--sinapse-bg-surface)]">
                          <div
                            className="h-full rounded-full bg-[var(--sinapse-accent)]"
                            style={{ width: `${item.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </SurfaceCard>

              <SurfaceCard className="p-5">
                <h2 className="text-sm font-semibold text-[var(--sinapse-text-primary)]">
                  Histórico de metas cumpridas
                </h2>
                {data.completedGoalsHistory.length === 0 ? (
                  <p className="mt-2 text-xs text-[var(--sinapse-text-secondary)]">
                    Conclua suas metas semanais para registrar conquistas aqui.
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-2">
                    {data.completedGoalsHistory.map((g) => (
                      <li
                        key={g.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--sinapse-success)]/25 bg-[var(--sinapse-success-soft)] px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-[var(--sinapse-text-primary)]">
                          {g.title}
                        </span>
                        <Badge tone="success">{g.targetLabel}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </SurfaceCard>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
