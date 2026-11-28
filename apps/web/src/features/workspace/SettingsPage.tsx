import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, RefreshCw, Server, Sparkles } from 'lucide-react';
import type { HealthResponse } from '@sinapse/shared';
import { Badge, MagneticButton, SurfaceCard } from '@sinapse/ui';
import { PageTransition } from '@/components/PageTransition';
import { useTheme } from '@/contexts/ThemeContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { apiRequest, HAS_CONFIGURED_API } from '@/services/api-client';

export function SettingsPage() {
  const navigate = useNavigate();
  const { theme, setTheme, glassQuality, setGlassQuality } = useTheme();
  const { profile, clearOnboardingProfile } = useWorkspace();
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
            Preferências do Workspace
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em]">Configurações</h1>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <SurfaceCard elevated padding="lg" className="space-y-4">
            <h2 className="text-sm font-semibold">Aparência & Liquid Glass</h2>
            <div>
              <label className="mb-2 block text-xs text-[var(--sinapse-text-secondary)]">
                Tema visual
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'dark', label: 'Escuro (#09090B)' },
                    { id: 'light', label: 'Claro Editorial' },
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
                Qualidade óptica dos efeitos em vidro
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'high', label: 'Alta fidelidade (Refração)' },
                    { id: 'low', label: 'Modo leve (Performance)' },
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
                <h2 className="text-sm font-semibold">Conexão Backend & Banco</h2>
                <Server className="h-4 w-4 text-[var(--sinapse-accent)]" />
              </div>

              {!HAS_CONFIGURED_API ? (
                <div className="rounded-xl border border-[var(--sinapse-accent)]/25 bg-[var(--sinapse-accent-soft)] p-3 text-xs text-[var(--sinapse-text-secondary)]">
                  Executando em produção no <strong className="text-[var(--sinapse-text-primary)]">modo demonstração local</strong>. Assim que o backend Fastify for hospedado na Fase 2, basta definir <code className="font-mono">VITE_API_URL</code> nas variáveis da Vercel.
                </div>
              ) : apiHealth ? (
                <div className="space-y-2 rounded-xl border border-[var(--sinapse-success)]/25 bg-[var(--sinapse-success-soft)]/45 p-3 text-xs">
                  <div className="flex items-center gap-2 font-medium text-[var(--sinapse-success)]">
                    <CheckCircle2 className="h-4 w-4" />
                    API Fastify conectada ({apiHealth.service} v{apiHealth.version})
                  </div>
                  <p className="text-[var(--sinapse-text-secondary)]">
                    PostgreSQL: <strong className="font-mono">{apiHealth.database}</strong> · Uptime:{' '}
                    {apiHealth.uptimeSeconds}s
                  </p>
                </div>
              ) : apiError ? (
                <div className="rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs text-[var(--sinapse-text-secondary)]">
                  API offline neste momento — o workspace continua operando com o motor local de
                  demonstração.
                </div>
              ) : null}

              <div className="rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] p-3 text-xs text-[var(--sinapse-text-secondary)]">
                Fuso horário configurado:{' '}
                <strong className="font-mono text-[var(--sinapse-text-primary)]">
                  {profile?.payload.routine.timezone ?? 'America/Sao_Paulo'}
                </strong>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <MagneticButton size="sm" variant="subtle" onClick={() => void checkApi()}>
                <RefreshCw className="h-3.5 w-3.5" />
                Testar API
              </MagneticButton>
              <MagneticButton size="sm" variant="primary" onClick={() => navigate('/onboarding')}>
                <Sparkles className="h-3.5 w-3.5" />
                Refazer Onboarding
              </MagneticButton>
              {profile ? (
                <button
                  type="button"
                  onClick={clearOnboardingProfile}
                  className="cursor-pointer rounded-full border border-[var(--sinapse-border)] px-3.5 py-2 text-xs text-[var(--sinapse-text-secondary)] hover:text-rose-400"
                >
                  Limpar perfil local
                </button>
              ) : null}
            </div>
          </SurfaceCard>
        </div>

        <SurfaceCard padding="md" className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--sinapse-text-secondary)]">
          <span>Documentação interativa da API (Swagger/OpenAPI)</span>
          <Badge tone="neutral">GET /docs</Badge>
        </SurfaceCard>
      </div>
    </PageTransition>
  );
}
