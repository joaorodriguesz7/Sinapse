import { Link } from 'react-router-dom';
import { CalendarPlus, Check, Play } from 'lucide-react';
import type { DailyPlanTask } from '@sinapse/shared';
import { Badge, EmptyState, SurfaceCard } from '@sinapse/ui';
import { useWorkspace } from '@/contexts/WorkspaceContext';

const STUDY_TYPE_BADGE: Record<DailyPlanTask['studyType'], string> = {
  THEORY: 'Teoria',
  QUESTIONS: 'Questões',
  REVIEW: 'Revisão',
  MOCK_EXAM: 'Simulado',
};

export function DailyPlanCard({ tasks }: { tasks: DailyPlanTask[] }) {
  const { completedPlanTaskIds, togglePlanTaskCompleted, openQuickSession } = useWorkspace();
  const completedCount = tasks.filter(
    (t) => t.completed || completedPlanTaskIds.includes(t.id),
  ).length;

  return (
    <SurfaceCard padding="md" className="flex h-full flex-col justify-between">
      <div>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-[var(--sinapse-text-primary)]">
              Planejamento do dia
            </h3>
            <p className="text-xs text-[var(--sinapse-text-secondary)]">
              {completedCount} de {tasks.length} blocos concluídos
            </p>
          </div>
          <Badge tone="neutral">{tasks.reduce((acc, t) => acc + t.plannedMinutes, 0)} min</Badge>
        </div>

        {tasks.length === 0 ? (
          <EmptyState
            compact
            icon={<CalendarPlus className="h-5 w-5" />}
            title="Nenhum bloco sugerido para hoje"
            description="Cadastre suas disciplinas para montar automaticamente os blocos do dia."
            action={
              <Link
                to="/app/disciplinas"
                className="inline-flex items-center rounded-full border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--sinapse-text-primary)] transition-colors hover:border-[var(--sinapse-accent)]/50"
              >
                Cadastrar disciplinas
              </Link>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {tasks.map((task) => {
              const done = task.completed || completedPlanTaskIds.includes(task.id);
              return (
                <div
                  key={task.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                    done
                      ? 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-canvas)]/45 opacity-75'
                      : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)]/75 hover:border-[var(--sinapse-border-strong)]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => togglePlanTaskCompleted(task.id)}
                      aria-label={done ? `Desmarcar ${task.subjectName}` : `Concluir ${task.subjectName}`}
                      className={`flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors ${
                        done
                          ? 'border-[var(--sinapse-success)] bg-[var(--sinapse-success)] text-[#09090B]'
                          : 'border-[var(--sinapse-border-strong)] bg-transparent'
                      }`}
                    >
                      {done ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : null}
                    </button>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: task.subjectColor }}
                        />
                        <span
                          className={`truncate text-xs font-semibold ${
                            done
                              ? 'line-through text-[var(--sinapse-text-secondary)]'
                              : 'text-[var(--sinapse-text-primary)]'
                          }`}
                        >
                          {task.subjectName}
                        </span>
                        <span className="rounded bg-[var(--sinapse-bg-secondary)] px-1.5 py-0.5 text-[10px] text-[var(--sinapse-text-secondary)]">
                          {STUDY_TYPE_BADGE[task.studyType]}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[var(--sinapse-text-secondary)]">
                        {task.topicTitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="hidden font-mono text-[11px] text-[var(--sinapse-text-muted)] sm:inline">
                      {task.scheduledWindow}
                    </span>
                    <button
                      type="button"
                      onClick={() => openQuickSession(task.subjectId)}
                      aria-label={`Iniciar ${task.subjectName}`}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[var(--sinapse-border)] text-[var(--sinapse-accent)] transition-colors hover:border-[var(--sinapse-accent)] hover:bg-[var(--sinapse-accent-soft)]"
                    >
                      <Play className="h-3 w-3 fill-current" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </SurfaceCard>
  );
}
