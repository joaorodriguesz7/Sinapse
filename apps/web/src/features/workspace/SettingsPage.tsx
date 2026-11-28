import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Cloud, RefreshCw, Sparkles } from 'lucide-react';
import type { HealthResponse } from '@sinapse/shared';
import { MagneticButton, SurfaceCard } from '@sinapse/ui';
import { PageTransition } from '@/components/PageTransition';
import { useTheme } from '@/contexts/ThemeContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useStudyProfile } from '@/hooks/useStudyProfile';
import { apiRequest, HAS_CONFIGURED_API } from '@/services/api-client';

export function SettingsPage() {
  const navigate = useNavigate();
  const { theme, setTheme, glassQuality, setGlassQuality } = useTheme();
  const { profile, clearOnboardingProfile } = useWorkspace();
  const { objectiveLabel } = useStudyProfile();
  const [apiHealth, setApiHealth] = useState<HealthResponse | null>(null);
  const [apiError, setApiError] = useState(false);

  const checkApi = async () => {
    if (!HAS_CONFIGURED_API) {
      setApiHealth(null);
      setApiError(false);
      return;
    }

    setApiError(false);
    try {
      const res = await apiRequest<HealthResponse>('/health');
      setApiHealth(res);
    } catch {
      setApiHealth(null);
      setApiError(true);
    }
  };

  useEffect(() => {
    void checkApi();
  }, []);

  return (
    <PageTransition>
      <div className="mx-auto max-w-4xl space-y-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.16em] text-[var(--sinapse-text-secondary)]">
            Preferências pessoais
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em]">Configurações</h1>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <SurfaceCard elevated padding="lg" className="space-y-4">
            <h2 className="text-sm font-semibold">Aparência e efeitos</h2>
            <div>
              <label className="mb-2 block text-xs text-[var(--sinapse-text-secondary)]">
                Tema visual
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'dark', label: 'Escuro' },
                    { id: 'light', label: 'Claro' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTheme(item.id)}
                    className={`cursor-pointer rounded-xl border py-2.5 text-xs font-semibold ${
                      theme === item.id
                        ? 'border-[var(--sinapse-accent)] bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-text-primary)]'
                        : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] text-[var(--sinapse-text-secondary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs text-[var(--sinapse-text-secondary)]">
                Intensidade dos efeitos translúcidos
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'high', label: 'Alta fidelidade' },
                    { id: 'low', label: 'Modo leve' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setGlassQuality(item.id)}
                    className={`cursor-pointer rounded-xl border py-2.5 text-xs font-semibold ${
                      glassQuality === item.id
                        ? 'border-[var(--sinapse-accent)] bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-text-primary)]'
                        : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] text-[var(--sinapse-text-secondary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </SurfaceCard>

          <SurfaceCard padding="lg" className="flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Conta e sincronização</h2>
                <Cloud className="h-4 w-4 text-[var(--sinapse-accent)]" />
              </div>

              {apiHealth ? (
                <div className="space-y-1.5 rounded-xl border border-[var(--sinapse-success)]/25 bg-[var(--sinapse-success-soft)]/45 p-3 text-xs">
                  <div className="flex items-center gap-2 font-medium text-[var(--sinapse-success)]">
                    <CheckCircle2 className="h-4 w-4" />
                    Sincronização na nuvem disponível
                  </div>
                  <p className="text-[var(--sinapse-text-secondary)]">
                    {apiHealth.database === 'connected'
                      ? 'Seus dados sincronizam automaticamente com sua conta.'
                      : 'Serviço online. Conecte uma conta para manter seu progresso na nuvem.'}
                  </p>
                </div>
              ) : apiError ? (
                <div className="rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs text-[var(--sinapse-text-secondary)]">
                  Sincronização indisponível no momento — seus estudos seguem salvos localmente neste navegador.
                </div>
              ) : (
                <div className="rounded-xl border border-[var(--sinapse-accent)]/25 bg-[var(--sinapse-accent-soft)] p-3 text-xs text-[var(--sinapse-text-secondary)]">
                  Verificando disponibilidade da sincronização na nuvem...
                </div>
              )}

              <div className="rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] p-3 text-xs text-[var(--sinapse-text-secondary)]">
                Objetivo atual:{' '}
                <strong className="text-[var(--sinapse-text-primary)]">{objectiveLabel}</strong>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <MagneticButton size="sm" variant="subtle" onClick={() => void checkApi()}>
                <RefreshCw className="h-3.5 w-3.5" />
                Verificar conexão
              </MagneticButton>
              <MagneticButton size="sm" variant="primary" onClick={() => navigate('/onboarding')}>
                <Sparkles className="h-3.5 w-3.5" />
                Ajustar objetivo e metas
              </MagneticButton>
              {profile ? (
                <button
                  type="button"
                  onClick={clearOnboardingProfile}
                  className="cursor-pointer rounded-full border border-[var(--sinapse-border)] px-3.5 py-2 text-xs text-[var(--sinapse-text-secondary)] hover:text-rose-400"
                >
                  Reiniciar perfil local
                </button>
              ) : null}
            </div>
          </SurfaceCard>
        </div>
      </div>
    </PageTransition>
  );
}
