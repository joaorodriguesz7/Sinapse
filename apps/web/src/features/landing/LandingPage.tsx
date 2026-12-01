import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Compass, Layers3, Sparkles } from 'lucide-react';
import { Badge, LiquidGlassSurface, MagneticButton, SinapseLogo, SurfaceCard } from '@sinapse/ui';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/contexts/AuthContext';
import { FeatureBentoShowcase } from './FeatureBentoShowcase';
import { HeroFloatingArtifacts } from './HeroFloatingArtifacts';
import { InteractiveDashboardPreview } from './InteractiveDashboardPreview';

export function LandingPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const startTarget = isAuthenticated
    ? user?.onboardingCompletedAt
      ? '/app'
      : '/onboarding'
    : '/cadastro';

  return (
    <div className="sinapse-ambient-backdrop min-h-screen bg-[var(--sinapse-bg-canvas)] text-[var(--sinapse-text-primary)]">
      {/* Navegação Flutuante em Liquid Glass */}
      <header className="sticky top-4 z-40 mx-auto max-w-5xl px-4">
        <LiquidGlassSurface
          variant="nav"
          className="flex items-center justify-between rounded-full px-4 py-2.5 sm:px-5"
        >
          <div className="flex items-center justify-between gap-4">
            <Link
              to="/"
              onClick={() => {
                const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
                window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
              }}
              aria-label="Voltar ao topo da página inicial do Sinapse"
              className="focus-visible:outline-none"
            >
              <SinapseLogo size={22} showWordmark />
            </Link>

            <nav aria-label="Navegação da landing" className="hidden items-center gap-6 text-xs font-medium text-[var(--sinapse-text-secondary)] md:flex">
              <a href="#recursos" className="transition-colors hover:text-[var(--sinapse-text-primary)]">
                Recursos
              </a>
              <a href="#metodo" className="transition-colors hover:text-[var(--sinapse-text-primary)]">
                Método
              </a>
              {isAuthenticated ? (
                <Link to={startTarget} className="transition-colors hover:text-[var(--sinapse-text-primary)]">
                  Meu painel
                </Link>
              ) : null}
            </nav>

            <div className="flex items-center gap-2">
              <ThemeToggle compact />
              {!isAuthenticated ? (
                <>
                  <Link
                    to="/entrar"
                    className="hidden rounded-full border border-[var(--sinapse-border)] px-3.5 py-1.5 text-xs font-medium text-[var(--sinapse-text-secondary)] transition-colors hover:border-[var(--sinapse-border-strong)] hover:text-[var(--sinapse-text-primary)] sm:inline-flex"
                  >
                    Entrar
                  </Link>
                  <MagneticButton
                    size="sm"
                    variant="primary"
                    onClick={() => navigate(startTarget)}
                  >
                    Começar agora
                    <ArrowRight className="h-3.5 w-3.5" />
                  </MagneticButton>
                </>
              ) : (
                <MagneticButton
                  size="sm"
                  variant="primary"
                  onClick={() => navigate(startTarget)}
                >
                  Abrir painel
                  <ArrowRight className="h-3.5 w-3.5" />
                </MagneticButton>
              )}
            </div>
          </div>
        </LiquidGlassSurface>
      </header>

      {/* Hero Editorial (Cosmos Direction) */}
      <section className="relative mx-auto max-w-6xl px-4 pt-16 pb-16 sm:px-6 sm:pt-24">
        <HeroFloatingArtifacts />

        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="mb-6 flex justify-center"
          >
            <Badge tone="accent">
              <Sparkles className="h-3 w-3" />
              Sinapse · Domine sua rotina, supere seus limites.
            </Badge>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="text-balance text-[clamp(2.65rem,6vw,4.75rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-[var(--sinapse-text-primary)]"
          >
            O seu futuro começa com foco.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-[var(--sinapse-text-secondary)] sm:text-lg"
          >
            Organize seus estudos, acompanhe sua evolução e transforme disciplina em resultados.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
          >
            <MagneticButton size="lg" variant="primary" onClick={() => navigate(startTarget)}>
              Começar agora
              <ArrowRight className="h-4 w-4" />
            </MagneticButton>
            {!isAuthenticated ? (
              <MagneticButton size="lg" variant="glass" onClick={() => navigate('/entrar')}>
                Já tenho conta
              </MagneticButton>
            ) : null}
          </motion.div>
        </div>

        <InteractiveDashboardPreview />
      </section>

      {/* Bento Grid de Recursos */}
      <FeatureBentoShowcase />

      {/* Fluxo em 3 atos */}
      <section id="metodo" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              step: '01',
              icon: Compass,
              title: 'Configure em 90 segundos',
              text: 'Defina objetivo, carga horária semanal, disciplinas e data da prova no onboarding interativo.',
            },
            {
              step: '02',
              icon: Layers3,
              title: 'Execute sem distrações',
              text: 'Registre suas horas líquidas com precisão, controle pausas e alimente questões e revisões.',
            },
            {
              step: '03',
              icon: CheckCircle2,
              title: 'Decida pelos dados',
              text: 'Enxergue pontos fortes, gargalos por disciplina e constância diária em um painel claro e elegante.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <SurfaceCard key={item.step} elevated padding="lg">
                <div className="mb-4 flex items-center justify-between">
                  <span className="font-mono text-xs text-[var(--sinapse-accent)]">
                    ETAPA {item.step}
                  </span>
                  <Icon className="h-4 w-4 text-[var(--sinapse-text-secondary)]" />
                </div>
                <h3 className="text-lg font-semibold tracking-tight">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--sinapse-text-secondary)]">
                  {item.text}
                </p>
              </SurfaceCard>
            );
          })}
        </div>
      </section>

      {/* Rodapé Editorial */}
      <footer className="border-t border-[var(--sinapse-border)] py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--sinapse-text-secondary)] sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <SinapseLogo size={20} showWordmark />
            <span>· Domine sua rotina, supere seus limites.</span>
          </div>
          <div className="flex items-center gap-5">
            {isAuthenticated ? (
              <Link to={startTarget} className="hover:text-[var(--sinapse-text-primary)]">
                Abrir painel
              </Link>
            ) : (
              <>
                <Link to="/cadastro" className="hover:text-[var(--sinapse-text-primary)]">
                  Criar conta
                </Link>
                <Link to="/entrar" className="hover:text-[var(--sinapse-text-primary)]">
                  Entrar
                </Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
