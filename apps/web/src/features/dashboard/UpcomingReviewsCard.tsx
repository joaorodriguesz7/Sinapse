import { Link } from 'react-router-dom';
import { ArrowRight, Clock, RotateCcw } from 'lucide-react';
import type { UpcomingReviewItem } from '@sinapse/shared';
import { Badge, EmptyState, SurfaceCard } from '@sinapse/ui';

export function UpcomingReviewsCard({ reviews }: { reviews: UpcomingReviewItem[] }) {
  return (
    <SurfaceCard padding="md" className="flex h-full flex-col justify-between">
      <div>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-[var(--sinapse-text-primary)]">
              Próximas revisões
            </h3>
            <p className="text-xs text-[var(--sinapse-text-secondary)]">
              Ciclos espaçados 24h · 7d · 15d · 30d
            </p>
          </div>
          <Link
            to="/app/revisoes"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sinapse-accent)] hover:underline"
          >
            Ver fila
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {reviews.length === 0 ? (
          <EmptyState
            compact
            icon={<RotateCcw className="h-5 w-5" />}
            title="Nenhuma revisão pendente"
            description="Conclua assuntos em Disciplinas ou agende manualmente para reforçar a memória."
            action={
              <Link
                to="/app/revisoes"
                className="inline-flex items-center rounded-full border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--sinapse-text-primary)] transition-colors hover:border-[var(--sinapse-accent)]/50"
              >
                Gerenciar revisões
              </Link>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)]/70 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: rev.subjectColor }}
                    />
                    <span className="truncate text-xs font-semibold text-[var(--sinapse-text-primary)]">
                      {rev.topicTitle}
                    </span>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--sinapse-text-secondary)]">
                    <span>{rev.subjectName}</span>
                    <span>·</span>
                    <Clock className="h-3 w-3" />
                    <span>{rev.dueAtLabel}</span>
                  </p>
                </div>

                <Badge
                  tone={
                    rev.status === 'OVERDUE'
                      ? 'warning'
                      : rev.status === 'TODAY'
                        ? 'accent'
                        : 'neutral'
                  }
                >
                  {rev.intervalLabel}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </SurfaceCard>
  );
}
