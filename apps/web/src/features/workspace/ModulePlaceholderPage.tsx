import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Layers, Play } from 'lucide-react';
import { Badge, MagneticButton, SurfaceCard } from '@sinapse/ui';
import { PageTransition } from '@/components/PageTransition';
import { useWorkspace } from '@/contexts/WorkspaceContext';

interface ModulePlaceholderPageProps {
  title: string;
  phase: string;
  description: string;
  plannedCapabilities: string[];
}

export function ModulePlaceholderPage({
  title,
  phase,
  description,
  plannedCapabilities,
}: ModulePlaceholderPageProps) {
  const navigate = useNavigate();
  const { openQuickSession } = useWorkspace();

  return (
    <PageTransition>
      <div className="mx-auto max-w-4xl space-y-5 py-4">
        <SurfaceCard elevated padding="lg">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Badge tone="accent" className="mb-3">
                <Layers className="h-3 w-3" />
                {phase}
              </Badge>
              <h1 className="text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">{title}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--sinapse-text-secondary)]">
                {description}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
            {plannedCapabilities.map((item) => (
              <div
                key={item}
                className="rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3.5 py-2.5 text-xs text-[var(--sinapse-text-secondary)]"
              >
                {item}
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap gap-3 border-t border-[var(--sinapse-border)] pt-5">
            <MagneticButton variant="subtle" size="sm" onClick={() => navigate('/app')}>
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar à Visão geral
            </MagneticButton>
            <MagneticButton variant="primary" size="sm" onClick={() => openQuickSession()}>
              <Play className="h-3.5 w-3.5 fill-current" />
              Abrir cronômetro de sessão
            </MagneticButton>
          </div>
        </SurfaceCard>
      </div>
    </PageTransition>
  );
}
