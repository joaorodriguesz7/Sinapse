import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Pause, Play, TrendingUp } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, XAxis } from 'recharts';
import { Badge, LiquidGlassSurface, ProgressRing, SurfaceCard } from '@sinapse/ui';

const PREVIEW_SERIES = [
  { day: 'Seg', hours: 3.1 },
  { day: 'Ter', hours: 2.8 },
  { day: 'Qua', hours: 4.0 },
  { day: 'Qui', hours: 3.5 },
  { day: 'Sex', hours: 4.2 },
  { day: 'Sáb', hours: 4.6 },
  { day: 'Dom', hours: 3.4 },
];

export function InteractiveDashboardPreview() {
  const [running, setRunning] = useState(true);
  const [seconds, setSeconds] = useState(2542); // 42m 22s

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto mt-14 max-w-5xl"
    >
      <div className="pointer-events-none absolute -inset-4 rounded-[36px] bg-gradient-to-b from-[#B8A6FF]/15 via-transparent to-[#86EFAC]/10 blur-2xl" />

      <LiquidGlassSurface variant="floating" className="p-3 sm:p-4">
        <div className="rounded-2xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-canvas)]/95 p-4 sm:p-6">
          {/* Barra superior da prévia */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sinapse-border)] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#86EFAC]" />
              <span className="text-xs font-medium text-[var(--sinapse-text-secondary)]">
                Prévia interativa · Visão do estudante
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone="demo">Exemplo interativo</Badge>
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--sinapse-border-strong)] bg-[var(--sinapse-bg-surface)] px-3 py-1 text-xs font-medium text-[var(--sinapse-text-primary)] transition-colors hover:border-[var(--sinapse-accent)]"
              >
                {running ? (
                  <>
                    <Pause className="h-3 w-3 text-[var(--sinapse-accent)]" />
                    Pausar foco
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3 text-[var(--sinapse-success)]" />
                    Retomar foco
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Mini Bento Grid */}
          <div className="grid gap-4 md:grid-cols-12">
            {/* Cronômetro vivo */}
            <SurfaceCard elevated padding="md" className="md:col-span-4 flex flex-col justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-[0.16em] text-[var(--sinapse-text-secondary)]">
                  Sessão em andamento
                </span>
                <p className="mt-1 text-sm font-medium text-[var(--sinapse-text-primary)]">
                  Direito Constitucional
                </p>
                <p className="text-xs text-[var(--sinapse-text-secondary)]">
                  Controle de Constitucionalidade
                </p>
              </div>
              <div className="my-5 font-mono text-4xl font-semibold tracking-tight tabular-nums text-[var(--sinapse-text-primary)]">
                00:{mins}:{secs}
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--sinapse-success)]">Horas líquidas exatas</span>
                <span className="font-mono text-[var(--sinapse-text-secondary)]">Pomodoro 50m</span>
              </div>
            </SurfaceCard>

            {/* Gráfico de evolução */}
            <SurfaceCard padding="md" className="md:col-span-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-xs text-[var(--sinapse-text-secondary)]">Evolução semanal</p>
                  <p className="text-xl font-semibold tabular-nums text-[var(--sinapse-text-primary)]">
                    25,6 horas líquidas
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sinapse-success-soft)] px-2.5 py-1 text-xs font-medium text-[var(--sinapse-success)]">
                  <TrendingUp className="h-3.5 w-3.5" />
                  +14%
                </span>
              </div>
              <div className="h-[135px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={PREVIEW_SERIES} margin={{ top: 6, right: 6, left: 6, bottom: 0 }}>
                    <defs>
                      <linearGradient id="landingPreviewGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#B8A6FF" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="#B8A6FF" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#A1A1AA', fontSize: 11 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="hours"
                      stroke="#B8A6FF"
                      strokeWidth={2}
                      fill="url(#landingPreviewGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </SurfaceCard>

            {/* Meta + Revisões */}
            <SurfaceCard padding="md" className="md:col-span-3 flex flex-col justify-between gap-4">
              <div className="flex items-center gap-3">
                <ProgressRing progress={84} size={64} strokeWidth={5} label="84%" />
                <div>
                  <p className="text-xs text-[var(--sinapse-text-secondary)]">Meta semanal</p>
                  <p className="text-sm font-semibold text-[var(--sinapse-text-primary)]">
                    21h / 25h
                  </p>
                </div>
              </div>
              <div className="space-y-2 border-t border-[var(--sinapse-border)] pt-3 text-xs">
                <div className="flex items-center justify-between text-[var(--sinapse-text-secondary)]">
                  <span>Questões resolvidas</span>
                  <span className="font-mono font-semibold text-[var(--sinapse-text-primary)]">829</span>
                </div>
                <div className="flex items-center justify-between text-[var(--sinapse-text-secondary)]">
                  <span>Taxa de acertos</span>
                  <span className="inline-flex items-center gap-1 font-mono font-semibold text-[var(--sinapse-success)]">
                    <CheckCircle2 className="h-3 w-3" />
                    81,4%
                  </span>
                </div>
              </div>
            </SurfaceCard>
          </div>
        </div>
      </LiquidGlassSurface>
    </motion.div>
  );
}
