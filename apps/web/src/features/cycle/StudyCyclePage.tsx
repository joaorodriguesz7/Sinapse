import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { distributeCycleMinutes } from '@sinapse/shared';
import {
  ArrowDown,
  ArrowUp,
  Play,
  Plus,
  RotateCw,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge, EmptyState, LiquidGlassSurface, ProgressRing, Skeleton, SurfaceCard } from '@sinapse/ui';
import { useAuth } from '@/contexts/AuthContext';
import { useStudyProfile } from '@/hooks/useStudyProfile';
import {
  advanceStudyCycle,
  createStudyCycle,
  deleteStudyCycle,
  listStudyCycles,
} from '@/services/cycle.service';
import { listSubjects } from '@/services/subjects.service';

interface DraftCycleRow {
  subjectId: string;
  weight: number;
  priority: number;
}

export function StudyCyclePage({ embedded = false }: { embedded?: boolean }) {
  const { isAuthenticated } = useAuth();
  const { isExamFocused } = useStudyProfile();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [showBuilder, setShowBuilder] = useState(false);
  const [cycleName, setCycleName] = useState('Ciclo Ponderado 20h');
  const [weeklyHours, setWeeklyHours] = useState(20);
  const [draftRows, setDraftRows] = useState<DraftCycleRow[]>([]);

  const { data: cycles = [], isLoading } = useQuery({
    queryKey: ['study-cycles', isAuthenticated],
    queryFn: () => listStudyCycles(isAuthenticated),
  });

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects', isAuthenticated],
    queryFn: () => listSubjects(isAuthenticated),
  });

  const activeCycle = cycles.find((c) => c.isActive) ?? cycles[0] ?? null;

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['study-cycles'] });
  };

  const advanceMutation = useMutation({
    mutationFn: (args: { cycleId: string; targetIndex?: number }) =>
      advanceStudyCycle(isAuthenticated, args.cycleId, args.targetIndex),
    onSuccess: invalidate,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createStudyCycle(isAuthenticated, {
        name: cycleName,
        weeklyHoursTarget: weeklyHours,
        autoDistribute: true,
        items: draftRows,
      }),
    onSuccess: () => {
      invalidate();
      setShowBuilder(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (cycleId: string) => deleteStudyCycle(isAuthenticated, cycleId),
    onSuccess: invalidate,
  });

  const openBuilder = () => {
    if (subjects.length > 0) {
      setDraftRows(
        subjects.slice(0, 6).map((s) => ({
          subjectId: s.id,
          weight: s.weight,
          priority: s.priority,
        })),
      );
    }
    setShowBuilder(true);
  };

  const moveRow = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= draftRows.length) return;
    const copy = [...draftRows];
    const [removed] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, removed!);
    setDraftRows(copy);
  };

  const previewMinutes = distributeCycleMinutes(draftRows, weeklyHours);

  const currentItem =
    activeCycle && activeCycle.items.length > 0
      ? activeCycle.items[activeCycle.currentItemIndex % activeCycle.items.length]
      : null;

  const totalCompletedRounds = activeCycle
    ? activeCycle.items.reduce((acc, item) => acc + item.completedCycles, 0)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        {!embedded ? (
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
              Rotação contínua de disciplinas
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--sinapse-text-primary)] sm:text-3xl">
              Ciclo de estudos
            </h1>
          </div>
        ) : (
          <div>
            <h2 className="text-base font-semibold text-[var(--sinapse-text-primary)]">
              Ciclo de estudos
            </h2>
            <p className="text-xs text-zinc-400">
              Alterne suas disciplinas em sequência contínua sem perder o ritmo
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={openBuilder}
          className="inline-flex items-center gap-2 rounded-xl bg-[#B8A6FF] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#c5b6ff]"
        >
          <Plus className="h-4 w-4" />
          Novo ciclo ponderado
        </button>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : activeCycle ? (
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <SurfaceCard className="space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-[var(--sinapse-text-primary)]">
                    {activeCycle.name}
                  </h2>
                  <Badge tone="success">Ativo</Badge>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  Meta semanal: {activeCycle.weeklyHoursTarget}h · Duração da volta completa:{' '}
                  {Math.round((activeCycle.totalCycleMinutes / 60) * 10) / 10}h
                </p>
              </div>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(activeCycle.id)}
                className="rounded-lg p-2 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-300"
                aria-label="Excluir ciclo ativo"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {activeCycle.items.map((item, idx) => {
                const isCurrent = idx === activeCycle.currentItemIndex % activeCycle.items.length;
                return (
                  <div
                    key={item.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition ${
                      isCurrent
                        ? 'border-[#B8A6FF]/50 bg-[#B8A6FF]/10'
                        : 'border-white/10 bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold text-[#09090B]"
                        style={{ backgroundColor: item.subjectColor }}
                      >
                        {idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-[var(--sinapse-text-primary)]">
                          {item.subjectName}
                        </p>
                        <p className="text-xs text-zinc-400">
                          Bloco de {item.plannedMinutes} min
                          {isExamFocused ? ` · Peso ${item.weight}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge tone={isCurrent ? 'accent' : 'neutral'}>
                        {item.completedCycles}x concluído
                      </Badge>
                      {!isCurrent ? (
                        <button
                          type="button"
                          onClick={() =>
                            advanceMutation.mutate({ cycleId: activeCycle.id, targetIndex: idx })
                          }
                          className="rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-white/10"
                        >
                          Retomar daqui
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </SurfaceCard>

          <div className="space-y-4">
            <LiquidGlassSurface variant="floating" className="p-6">
              <p className="text-xs uppercase tracking-[0.18em] text-[#B8A6FF]">
                Próxima parada do ciclo
              </p>
              {currentItem ? (
                <div className="mt-4 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-semibold text-[var(--sinapse-text-primary)]">
                        {currentItem.subjectName}
                      </h3>
                      <p className="mt-1 text-xs text-zinc-400">
                        Meta desta etapa: {currentItem.plannedMinutes} minutos líquidos
                      </p>
                    </div>
                    <ProgressRing
                      progress={
                        ((activeCycle.currentItemIndex + 1) / Math.max(1, activeCycle.items.length)) *
                        100
                      }
                      size={68}
                      strokeWidth={6}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/app/sessoes?subjectId=${currentItem.subjectId}`)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#86EFAC] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#9af4ba]"
                    >
                      <Play className="h-4 w-4" />
                      Iniciar no cronômetro
                    </button>
                    <button
                      type="button"
                      onClick={() => advanceMutation.mutate({ cycleId: activeCycle.id })}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-xs font-medium text-[var(--sinapse-text-primary)] hover:bg-white/10"
                    >
                      <SkipForward className="h-4 w-4 text-[#B8A6FF]" />
                      Avançar etapa
                    </button>
                  </div>
                </div>
              ) : null}
            </LiquidGlassSurface>

            <SurfaceCard className="p-5">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <RotateCw className="h-4 w-4 text-[#B8A6FF]" />
                Estatística de continuidade
              </div>
              <p className="mt-2 text-2xl font-semibold text-[var(--sinapse-text-primary)]">
                {totalCompletedRounds}{' '}
                <span className="text-sm font-normal text-zinc-400">blocos concluídos</span>
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Mesmo se um dia falhar, seu próximo bloco continua exatamente na etapa{' '}
                {(activeCycle.currentItemIndex % Math.max(1, activeCycle.items.length)) + 1}.
              </p>
            </SurfaceCard>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={<RotateCw className="h-6 w-6" />}
          title="Você ainda não possui um ciclo ativo"
          description="Gere um ciclo contínuo com suas disciplinas para alternar blocos sem perder a sequência."
          action={
            <button
              type="button"
              onClick={openBuilder}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--sinapse-accent)] px-4 py-2 text-xs font-semibold text-[#09090B]"
            >
              <Plus className="h-4 w-4" />
              Gerar primeiro ciclo
            </button>
          }
        />
      )}

      {showBuilder ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Configurar ciclo de estudos"
        >
          <LiquidGlassSurface variant="modal" className="w-full max-w-xl p-6">
            <h2 className="text-lg font-semibold text-[var(--sinapse-text-primary)]">
              Configurar ciclo ponderado
            </h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-zinc-300">Nome do ciclo</label>
                <input
                  value={cycleName}
                  onChange={(e) => setCycleName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#B8A6FF]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-300">
                  Disponibilidade semanal (h)
                </label>
                <input
                  type="number"
                  min={2}
                  max={100}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value) || 10)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#B8A6FF]"
                />
              </div>
            </div>

            <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
              {draftRows.map((row, idx) => {
                const subj = subjects.find((s) => s.id === row.subjectId);
                return (
                  <div
                    key={`${row.subjectId}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-white">{subj?.name ?? 'Disciplina'}</span>
                    <div className="flex items-center gap-2">
                      <label className="text-zinc-400">
                        Peso
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          max="10"
                          value={row.weight}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 1;
                            setDraftRows((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, weight: val } : r)),
                            );
                          }}
                          className="ml-1.5 w-14 rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-white"
                        />
                      </label>
                      <span className="rounded-md bg-[#B8A6FF]/15 px-2 py-1 text-[#B8A6FF]">
                        {previewMinutes[idx] ?? 60} min
                      </span>
                      <button
                        type="button"
                        onClick={() => moveRow(idx, -1)}
                        className="rounded p-1 text-zinc-400 hover:bg-white/10"
                        aria-label="Mover para cima"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveRow(idx, 1)}
                        className="rounded p-1 text-zinc-400 hover:bg-white/10"
                        aria-label="Mover para baixo"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBuilder(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs text-zinc-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={draftRows.length === 0}
                onClick={() => createMutation.mutate()}
                className="rounded-xl bg-[#B8A6FF] px-4 py-2 text-xs font-semibold text-[#09090B] disabled:opacity-50"
              >
                Salvar ciclo ativo
              </button>
            </div>
          </LiquidGlassSurface>
        </div>
      ) : null}
    </div>
  );
}
