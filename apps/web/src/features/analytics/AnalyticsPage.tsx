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
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Flame, Gauge, Target, Trophy } from 'lucide-react';
import { Badge, SurfaceCard } from '@sinapse/ui';
import { useAuth } from '@/contexts/AuthContext';
import { downloadAnalyticsFile, fetchAnalytics } from '@/services/analytics.service';

const PERIODS: Array<{ value: AnalyticsPeriod; label: string }> = [
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: '90d', label: '90 dias' },
  { value: 'all', label: 'Tudo' },
];

const HEATMAP_LEVEL_CLASSES: Record<number, string> = {
  0: 'bg-white/[0.04] border-white/5',
  1: 'bg-[#B8A6FF]/25 border-[#B8A6FF]/30',
  2: 'bg-[#B8A6FF]/50 border-[#B8A6FF]/50',
  3: 'bg-[#B8A6FF]/80 border-[#B8A6FF]/80',
  4: 'bg-[#86EFAC] border-[#86EFAC]',
};

export function AnalyticsPage() {
  const { isAuthenticated } = useAuth();
  const [period, setPeriod] = useState<AnalyticsPeriod>('30d');

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', isAuthenticated, period],
    queryFn: () => fetchAnalytics(isAuthenticated, period),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
            Telemetria completa · Evolução &amp; Consistência
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--sinapse-text-primary)] sm:text-3xl">
            Desempenho e Analytics
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
            {PERIODS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setPeriod(p.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  period === p.value
                    ? 'bg-[#B8A6FF] text-[#09090B]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {data ? (
            <>
              <button
                type="button"
                onClick={() => downloadAnalyticsFile(data, 'csv')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-[var(--sinapse-text-primary)] hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5 text-[#86EFAC]" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => downloadAnalyticsFile(data, 'json')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-[var(--sinapse-text-primary)] hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5 text-[#B8A6FF]" />
                JSON
              </button>
            </>
          ) : null}
        </div>
      </div>

      {isLoading || !data ? (
        <SurfaceCard className="p-8 text-center text-sm text-zinc-400">
          Calculando séries temporais e indicadores...
        </SurfaceCard>
      ) : (
        <>
          {/* 9. Indicadores de produtividade */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SurfaceCard className="p-4">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Gauge className="h-4 w-4 text-[#B8A6FF]" />
                Média por sessão &amp; Ritmo
              </div>
              <p className="mt-1 text-2xl font-semibold text-[var(--sinapse-text-primary)]">
                {data.productivityIndicators.avgSessionMinutes} min
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                {data.productivityIndicators.questionsPerHour} questões / hora líquida
              </p>
            </SurfaceCard>

            <SurfaceCard className="p-4">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Flame className="h-4 w-4 text-amber-400" />
                Sequências (Streaks)
              </div>
              <p className="mt-1 text-2xl font-semibold text-[var(--sinapse-text-primary)]">
                {data.productivityIndicators.currentStreakDays}d atuais
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Recorde histórico: {data.productivityIndicators.longestStreakDays} dias
              </p>
            </SurfaceCard>

            <SurfaceCard className="p-4">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Target className="h-4 w-4 text-[#86EFAC]" />
                Planejado vs Realizado
              </div>
              <p className="mt-1 text-2xl font-semibold text-[#86EFAC]">
                {data.plannedVsActual.adherencePct}%
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                {Math.round(data.plannedVsActual.actualMinutes / 60)}h de{' '}
                {Math.round(data.plannedVsActual.plannedMinutes / 60)}h planejadas
              </p>
            </SurfaceCard>

            <SurfaceCard className="p-4">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Trophy className="h-4 w-4 text-[#B8A6FF]" />
                Superação no Caderno de Erros
              </div>
              <p className="mt-1 text-2xl font-semibold text-[var(--sinapse-text-primary)]">
                {data.productivityIndicators.resolvedMistakesRatePct}%
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                {data.productivityIndicators.totalNetHours}h líquidas no recorte
              </p>
            </SurfaceCard>
          </div>

          {/* 1. Area Chart (Evolução) + 2. Bar Chart (Disciplinas) */}
          <div className="grid gap-6 lg:grid-cols-2">
            <SurfaceCard className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[var(--sinapse-text-primary)]">
                  Evolução de horas líquidas (Realizado vs Meta diária)
                </h2>
                <Badge tone="accent">Área</Badge>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.hoursEvolution}>
                    <defs>
                      <linearGradient id="sinapseHoursGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#B8A6FF" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#B8A6FF" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="label" stroke="#A1A1AA" fontSize={11} />
                    <YAxis stroke="#A1A1AA" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#111113',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '12px',
                      }}
                    />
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
            </SurfaceCard>

            <SurfaceCard className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[var(--sinapse-text-primary)]">
                  Horas acumuladas por disciplina
                </h2>
                <Badge>Barras</Badge>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.hoursBySubject}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="subjectName" stroke="#A1A1AA" fontSize={11} />
                    <YAxis stroke="#A1A1AA" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#111113',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '12px',
                      }}
                    />
                    <Bar dataKey="hours" name="Horas" radius={[8, 8, 0, 0]}>
                      {data.hoursBySubject.map((entry) => (
                        <Cell key={entry.subjectId} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SurfaceCard>
          </div>

          {/* 3. Donut + 5. Radar + 6. Line Accuracy */}
          <div className="grid gap-6 lg:grid-cols-3">
            <SurfaceCard className="p-5">
              <h2 className="mb-3 text-sm font-semibold text-[var(--sinapse-text-primary)]">
                Distribuição do tempo
              </h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.timeDistribution}
                      dataKey="minutes"
                      nameKey="subjectName"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {data.timeDistribution.map((entry) => (
                        <Cell key={entry.subjectId} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#111113',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </SurfaceCard>

            <SurfaceCard className="p-5">
              <h2 className="mb-3 text-sm font-semibold text-[var(--sinapse-text-primary)]">
                Radar de equilíbrio por disciplina
              </h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={data.subjectRadar}>
                    <PolarGrid stroke="rgba(255,255,255,0.12)" />
                    <PolarAngleAxis dataKey="subjectName" stroke="#A1A1AA" fontSize={10} />
                    <Radar
                      name="Acertos %"
                      dataKey="accuracyPct"
                      stroke="#B8A6FF"
                      fill="#B8A6FF"
                      fillOpacity={0.35}
                    />
                    <Radar
                      name="Edital %"
                      dataKey="masteryPct"
                      stroke="#86EFAC"
                      fill="#86EFAC"
                      fillOpacity={0.22}
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </SurfaceCard>

            <SurfaceCard className="p-5">
              <h2 className="mb-3 text-sm font-semibold text-[var(--sinapse-text-primary)]">
                Evolução da taxa de acertos (%)
              </h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.accuracyEvolution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="label" stroke="#A1A1AA" fontSize={11} />
                    <YAxis domain={[0, 100]} stroke="#A1A1AA" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#111113',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '12px',
                      }}
                    />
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
            </SurfaceCard>
          </div>

          {/* 4. Heatmap estilo GitHub + 10. Distribuição por tipo + 8. Metas cumpridas */}
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <SurfaceCard className="p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--sinapse-text-primary)]">
                  Heatmap de consistência diária (últimas 12 semanas)
                </h2>
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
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
                <div className="mt-3 space-y-2.5">
                  {data.studyTypeDistribution.map((item) => (
                    <div key={item.studyType} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-zinc-300">{item.label}</span>
                        <span className="text-zinc-400">
                          {item.minutes} min ({item.percentage}%)
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#B8A6FF]"
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </SurfaceCard>

              <SurfaceCard className="p-5">
                <h2 className="text-sm font-semibold text-[var(--sinapse-text-primary)]">
                  Histórico de metas cumpridas
                </h2>
                {data.completedGoalsHistory.length === 0 ? (
                  <p className="mt-2 text-xs text-zinc-400">
                    Conclua suas metas semanais para registrar conquistas aqui.
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-2">
                    {data.completedGoalsHistory.map((g) => (
                      <li
                        key={g.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#86EFAC]/20 bg-[#86EFAC]/5 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-zinc-200">{g.title}</span>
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
