import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Command,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Timer,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatNetDuration, computeNetStudySeconds } from '@sinapse/shared';
import { LiquidGlassSurface, MagneticButton, SinapseLogo } from '@sinapse/ui';
import { CommandPalette } from '@/components/CommandPalette';
import { QuickSessionModal } from '@/components/QuickSessionModal';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useCommandPalette } from '@/hooks/useCommandPalette';
import { useStudyProfile } from '@/hooks/useStudyProfile';

export const WORKSPACE_NAV_ITEMS = [
  {
    to: '/app',
    label: 'Início',
    icon: LayoutDashboard,
    end: true,
    matchPrefixes: ['/app'],
  },
  {
    to: '/app/planejamento',
    label: 'Planejamento',
    icon: Calendar,
    end: false,
    matchPrefixes: ['/app/planejamento', '/app/calendario', '/app/ciclo', '/app/metas'],
  },
  {
    to: '/app/disciplinas',
    label: 'Disciplinas',
    icon: BookOpen,
    end: false,
    matchPrefixes: ['/app/disciplinas'],
  },
  {
    to: '/app/revisoes',
    label: 'Revisões',
    icon: RotateCcw,
    end: false,
    matchPrefixes: ['/app/revisoes'],
  },
  {
    to: '/app/desempenho',
    label: 'Desempenho',
    icon: BarChart3,
    end: false,
    matchPrefixes: ['/app/desempenho', '/app/questoes', '/app/caderno-erros', '/app/sessoes'],
  },
] as const;

export function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const commandPalette = useCommandPalette();
  const { user, isAuthenticated, logout } = useAuth();
  const { activeTimer, openQuickSession, profile } = useWorkspace();
  const { objectiveLabel } = useStudyProfile();

  const liveSeconds = activeTimer
    ? computeNetStudySeconds(
        activeTimer.startedAtMs,
        Date.now(),
        activeTimer.pauses,
        activeTimer.activePauseStartedAtMs,
      )
    : 0;

  const isNavItemActive = (item: (typeof WORKSPACE_NAV_ITEMS)[number]) => {
    if (item.end) {
      return location.pathname === item.to;
    }
    return item.matchPrefixes.some(
      (prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`),
    );
  };

  const displayName =
    isAuthenticated && user
      ? user.name
      : profile?.payload.studentName || 'Visitante';

  return (
    <div className="sinapse-ambient-backdrop min-h-screen bg-[var(--sinapse-bg-canvas)] text-[var(--sinapse-text-primary)]">
      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1600px] gap-4 px-3 py-3 sm:px-5 sm:py-4">
        {/* Sidebar Desktop em Liquid Glass */}
        <aside
          className={`hidden shrink-0 md:flex md:flex-col transition-all duration-300 ${
            collapsed ? 'w-[84px]' : 'w-[248px]'
          }`}
        >
          <LiquidGlassSurface
            variant="nav"
            className="sticky top-4 flex h-[calc(100vh-2rem)] flex-col justify-between p-3"
          >
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between px-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="cursor-pointer text-left focus-visible:outline-none"
                  title="Ir para a página inicial"
                >
                  <SinapseLogo size={24} showWordmark={!collapsed} />
                </button>
                <button
                  type="button"
                  onClick={() => setCollapsed((c) => !c)}
                  aria-label={collapsed ? 'Expandir sidebar' : 'Recolher sidebar'}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--sinapse-border)] text-[var(--sinapse-text-secondary)] transition-colors hover:text-[var(--sinapse-text-primary)]"
                >
                  {collapsed ? (
                    <ChevronRight className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronLeft className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              {/* Ação principal de foco */}
              <MagneticButton
                size="sm"
                variant={activeTimer ? 'glass' : 'primary'}
                onClick={() => openQuickSession()}
                className={collapsed ? 'w-full justify-center px-0' : 'w-full justify-center'}
                title={collapsed ? 'Iniciar sessão de estudos' : undefined}
              >
                <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
                {!collapsed ? (
                  activeTimer ? (
                    <span className="font-mono tabular-nums">
                      {formatNetDuration(liveSeconds)}
                    </span>
                  ) : (
                    <span>Iniciar estudo</span>
                  )
                ) : null}
              </MagneticButton>

              <nav aria-label="Navegação principal" className="flex flex-col gap-1">
                {WORKSPACE_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(item);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      title={collapsed ? item.label : undefined}
                      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all ${
                        active
                          ? 'bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-text-primary)] shadow-[inset_0_0_0_1px_rgba(184,166,255,0.28)]'
                          : 'text-[var(--sinapse-text-secondary)] hover:bg-white/[0.04] hover:text-[var(--sinapse-text-primary)]'
                      } ${collapsed ? 'justify-center px-2' : ''}`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active
                            ? 'text-[var(--sinapse-accent)]'
                            : 'text-[var(--sinapse-text-secondary)] group-hover:text-[var(--sinapse-text-primary)]'
                        }`}
                      />
                      {!collapsed ? <span className="truncate">{item.label}</span> : null}
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            {/* Menu do Perfil + Tema em Liquid Glass */}
            <div className="relative space-y-2 border-t border-[var(--sinapse-border)] pt-3">
              <AnimatePresence>
                {profileMenuOpen && !collapsed ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 bottom-full left-0 z-30 mb-2"
                  >
                    <LiquidGlassSurface variant="floating" className="space-y-1 p-2 shadow-2xl">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/app/sessoes');
                        }}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-[var(--sinapse-text-primary)] transition-colors hover:bg-white/[0.06]"
                      >
                        <Timer className="h-3.5 w-3.5 text-[var(--sinapse-accent)]" />
                        <span>Cronômetro completo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/app/configuracoes');
                        }}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-[var(--sinapse-text-primary)] transition-colors hover:bg-white/[0.06]"
                      >
                        <Settings className="h-3.5 w-3.5 text-[var(--sinapse-text-secondary)]" />
                        <span>Configurações</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/onboarding');
                        }}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-[var(--sinapse-text-primary)] transition-colors hover:bg-white/[0.06]"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[var(--sinapse-accent)]" />
                        <span>Ajustar objetivo e metas</span>
                      </button>
                      <div className="my-1 border-t border-[var(--sinapse-border)]" />
                      {isAuthenticated ? (
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            void logout().then(() => navigate('/', { replace: true }));
                          }}
                          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-rose-300 transition-colors hover:bg-rose-500/10"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Sair da conta</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            navigate('/entrar');
                          }}
                          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--sinapse-accent)] transition-colors hover:bg-[var(--sinapse-accent-soft)]"
                        >
                          <LogIn className="h-3.5 w-3.5" />
                          <span>Entrar / Salvar na nuvem</span>
                        </button>
                      )}
                    </LiquidGlassSurface>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              {!collapsed ? (
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  aria-expanded={profileMenuOpen}
                  aria-label="Abrir menu do perfil"
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)]/60 px-3 py-2 text-left text-xs transition-colors hover:border-[var(--sinapse-border-strong)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-accent)]">
                      <User className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[var(--sinapse-text-primary)]">
                        {displayName}
                      </p>
                      <p className="truncate text-[10px] text-[var(--sinapse-text-muted)]">
                        {objectiveLabel}
                      </p>
                    </div>
                  </div>
                  <ChevronUp
                    className={`h-3.5 w-3.5 shrink-0 text-[var(--sinapse-text-secondary)] transition-transform ${
                      profileMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/app/configuracoes')}
                  aria-label="Configurações"
                  title="Configurações"
                  className="mx-auto flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--sinapse-border)] text-[var(--sinapse-text-secondary)] hover:text-[var(--sinapse-text-primary)]"
                >
                  <Settings className="h-4 w-4" />
                </button>
              )}

              <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between px-1'}`}>
                <ThemeToggle compact={collapsed} />
                {!collapsed ? (
                  <button
                    type="button"
                    onClick={commandPalette.open}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--sinapse-border)] px-2.5 py-1 text-[11px] font-mono text-[var(--sinapse-text-secondary)] hover:border-[var(--sinapse-border-strong)] hover:text-[var(--sinapse-text-primary)]"
                    aria-label="Abrir busca rápida"
                  >
                    <Command className="h-3 w-3" />K
                  </button>
                ) : null}
              </div>
            </div>
          </LiquidGlassSurface>
        </aside>

        {/* Área Principal */}
        <div className="flex min-w-0 flex-1 flex-col pb-24 md:pb-6">
          {/* Topbar enxuta */}
          <header className="mb-4 flex items-center justify-between gap-3 px-1 pt-1">
            <div className="flex items-center gap-3 md:hidden">
              <button
                type="button"
                onClick={() => {
                  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
                  window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
                }}
                aria-label="Voltar ao topo"
                className="cursor-pointer text-left focus-visible:outline-none"
              >
                <SinapseLogo size={24} showWordmark />
              </button>
            </div>

            <div className="hidden items-center gap-2.5 md:flex">
              <button
                type="button"
                onClick={commandPalette.open}
                className="flex cursor-pointer items-center gap-3 rounded-full border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)]/80 px-3.5 py-1.5 text-xs text-[var(--sinapse-text-secondary)] transition-colors hover:border-[var(--sinapse-border-strong)] hover:text-[var(--sinapse-text-primary)]"
              >
                <span>Buscar disciplina, plano ou ação...</span>
                <kbd className="rounded border border-[var(--sinapse-border)] px-1.5 py-0.5 font-mono text-[10px]">
                  ⌘K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-2 md:hidden">
              <ThemeToggle compact />
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setMobileMenuOpen(true);
                }}
                aria-label="Abrir menu do perfil e seções"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] text-[var(--sinapse-text-secondary)]"
              >
                <Menu className="h-4 w-4" />
              </button>
            </div>

            {activeTimer ? (
              <div className="hidden items-center gap-2 md:flex">
                <button
                  type="button"
                  onClick={() => openQuickSession()}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--sinapse-accent)]/30 bg-[var(--sinapse-accent-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--sinapse-text-primary)]"
                >
                  <span className="h-2 w-2 rounded-full bg-[var(--sinapse-success)]" />
                  <span>{activeTimer.subjectName}</span>
                  <span className="font-mono tabular-nums text-[var(--sinapse-accent)]">
                    {formatNetDuration(liveSeconds)}
                  </span>
                </button>
              </div>
            ) : null}
          </header>

          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Navegação Mobile Inferior Flutuante em Liquid Glass */}
      <div className="fixed inset-x-3 bottom-3 z-40 md:hidden">
        <LiquidGlassSurface variant="nav" className="px-2 py-2">
          <nav aria-label="Navegação móvel" className="flex items-center justify-around">
            <NavLink
              to="/app"
              end
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-medium ${
                  isActive ? 'text-[var(--sinapse-accent)]' : 'text-[var(--sinapse-text-secondary)]'
                }`
              }
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Início</span>
            </NavLink>
            <NavLink
              to="/app/planejamento"
              className={() =>
                `flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-medium ${
                  isNavItemActive(WORKSPACE_NAV_ITEMS[1]!)
                    ? 'text-[var(--sinapse-accent)]'
                    : 'text-[var(--sinapse-text-secondary)]'
                }`
              }
            >
              <Calendar className="h-4 w-4" />
              <span>Planejar</span>
            </NavLink>
            <button
              type="button"
              onClick={() => openQuickSession()}
              aria-label="Iniciar sessão de estudo"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[var(--sinapse-accent)] text-[#09090B] shadow-lg"
            >
              <Play className="h-4 w-4 fill-current" />
            </button>
            <NavLink
              to="/app/disciplinas"
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-medium ${
                  isActive ? 'text-[var(--sinapse-accent)]' : 'text-[var(--sinapse-text-secondary)]'
                }`
              }
            >
              <BookOpen className="h-4 w-4" />
              <span>Matérias</span>
            </NavLink>
            <NavLink
              to="/app/desempenho"
              className={() =>
                `flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-medium ${
                  isNavItemActive(WORKSPACE_NAV_ITEMS[4]!)
                    ? 'text-[var(--sinapse-accent)]'
                    : 'text-[var(--sinapse-text-secondary)]'
                }`
              }
            >
              <BarChart3 className="h-4 w-4" />
              <span>Evolução</span>
            </NavLink>
          </nav>
        </LiquidGlassSurface>
      </div>

      {/* Gaveta Mobile (Revisões, Perfil e Configurações) */}
      <AnimatePresence>
        {mobileMenuOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end bg-black/65 p-3 backdrop-blur-sm md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <LiquidGlassSurface variant="modal" className="space-y-4 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">{displayName}</p>
                    <p className="text-xs text-[var(--sinapse-text-secondary)]">{objectiveLabel}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-full p-1 text-[var(--sinapse-text-secondary)]"
                    aria-label="Fechar menu"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <NavLink
                    to="/app/revisoes"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl border border-[var(--sinapse-border)] px-3 py-2.5 text-xs font-medium"
                  >
                    <RotateCcw className="h-4 w-4 text-[var(--sinapse-accent)]" />
                    <span>Revisões</span>
                  </NavLink>
                  <NavLink
                    to="/app/sessoes"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl border border-[var(--sinapse-border)] px-3 py-2.5 text-xs font-medium"
                  >
                    <Timer className="h-4 w-4 text-[var(--sinapse-accent)]" />
                    <span>Cronômetro</span>
                  </NavLink>
                  <NavLink
                    to="/app/configuracoes"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl border border-[var(--sinapse-border)] px-3 py-2.5 text-xs font-medium"
                  >
                    <Settings className="h-4 w-4 text-[var(--sinapse-text-secondary)]" />
                    <span>Configurações</span>
                  </NavLink>
                  <NavLink
                    to="/onboarding"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl border border-[var(--sinapse-border)] px-3 py-2.5 text-xs font-medium"
                  >
                    <Sparkles className="h-4 w-4 text-[var(--sinapse-accent)]" />
                    <span>Perfil inicial</span>
                  </NavLink>
                </div>

                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void logout().then(() => navigate('/', { replace: true }));
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-medium text-rose-300"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sair da conta
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/entrar');
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--sinapse-accent)] py-2.5 text-xs font-semibold text-[#09090B]"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Entrar / Salvar na nuvem
                  </button>
                )}
              </LiquidGlassSurface>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <CommandPalette isOpen={commandPalette.isOpen} onClose={commandPalette.close} />
      <QuickSessionModal />
    </div>
  );
}
