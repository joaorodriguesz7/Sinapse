import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Command,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Play,
  Repeat,
  RotateCcw,
  Settings,
  Sparkles,
  Target,
  Timer,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatNetDuration, computeNetStudySeconds } from '@sinapse/shared';
import { Badge, LiquidGlassSurface, MagneticButton, SinapseLogo } from '@sinapse/ui';
import { CommandPalette } from '@/components/CommandPalette';
import { QuickSessionModal } from '@/components/QuickSessionModal';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useCommandPalette } from '@/hooks/useCommandPalette';

export const WORKSPACE_NAV_ITEMS = [
  { to: '/app', label: 'Visão geral', icon: LayoutDashboard, end: true },
  { to: '/app/sessoes', label: 'Sessão de estudos', icon: Timer },
  { to: '/app/calendario', label: 'Calendário', icon: Calendar },
  { to: '/app/disciplinas', label: 'Disciplinas', icon: BookOpen },
  { to: '/app/ciclo', label: 'Ciclo de estudos', icon: Repeat },
  { to: '/app/questoes', label: 'Questões', icon: CheckSquare },
  { to: '/app/caderno-erros', label: 'Caderno de erros', icon: AlertTriangle },
  { to: '/app/revisoes', label: 'Revisões', icon: RotateCcw },
  { to: '/app/desempenho', label: 'Desempenho', icon: BarChart3 },
  { to: '/app/metas', label: 'Metas', icon: Target },
  { to: '/app/configuracoes', label: 'Configurações', icon: Settings },
] as const;

export function AppShell() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const commandPalette = useCommandPalette();
  const { user, isAuthenticated, logout } = useAuth();
  const { activeTimer, openQuickSession, profile } = useWorkspace();

  const liveSeconds = activeTimer
    ? computeNetStudySeconds(
        activeTimer.startedAtMs,
        Date.now(),
        activeTimer.pauses,
        activeTimer.activePauseStartedAtMs,
      )
    : 0;

  return (
    <div className="sinapse-ambient-backdrop min-h-screen bg-[var(--sinapse-bg-canvas)] text-[var(--sinapse-text-primary)]">
      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1600px] gap-4 px-3 py-3 sm:px-5 sm:py-4">
        {/* Sidebar Desktop em Liquid Glass */}
        <aside
          className={`hidden shrink-0 md:flex md:flex-col transition-all duration-300 ${
            collapsed ? 'w-[84px]' : 'w-[252px]'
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

              <nav aria-label="Navegação principal" className="flex flex-col gap-1">
                {WORKSPACE_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={'end' in item ? item.end : false}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `group flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-all ${
                          isActive
                            ? 'bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-text-primary)] shadow-[inset_0_0_0_1px_rgba(184,166,255,0.28)]'
                            : 'text-[var(--sinapse-text-secondary)] hover:bg-white/[0.04] hover:text-[var(--sinapse-text-primary)]'
                        } ${collapsed ? 'justify-center px-2' : ''}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            className={`h-4 w-4 shrink-0 transition-colors ${
                              isActive
                                ? 'text-[var(--sinapse-accent)]'
                                : 'text-[var(--sinapse-text-secondary)] group-hover:text-[var(--sinapse-text-primary)]'
                            }`}
                          />
                          {!collapsed ? <span className="truncate">{item.label}</span> : null}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-2 border-t border-[var(--sinapse-border)] pt-3">
              {!collapsed ? (
                isAuthenticated && user ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)]/60 px-3 py-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[var(--sinapse-text-primary)]">
                        {user.name}
                      </p>
                      <p className="truncate text-[10px] text-[var(--sinapse-text-muted)]">
                        {user.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void logout()}
                      aria-label="Sair da conta"
                      title="Sair da conta"
                      className="cursor-pointer rounded-lg p-1.5 text-[var(--sinapse-text-secondary)] hover:text-rose-400"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => navigate('/entrar')}
                      className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[var(--sinapse-accent)]/25 bg-[var(--sinapse-accent-soft)] px-3 py-2 text-left text-xs font-medium text-[var(--sinapse-text-primary)] transition-colors hover:border-[var(--sinapse-accent)]"
                    >
                      <span className="flex items-center gap-2">
                        <LogIn className="h-3.5 w-3.5 text-[var(--sinapse-accent)]" />
                        <span>Entrar / Sincronizar</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/onboarding')}
                      className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)]/60 px-3 py-2 text-left text-xs text-[var(--sinapse-text-secondary)] transition-colors hover:border-[var(--sinapse-border-strong)] hover:text-[var(--sinapse-text-primary)]"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Sparkles className="h-3.5 w-3.5 text-[var(--sinapse-accent)]" />
                        <span className="truncate">
                          {profile ? profile.payload.studentName : 'Configurar Onboarding'}
                        </span>
                      </span>
                    </button>
                  </div>
                )
              ) : null}

              <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between px-1'}`}>
                <ThemeToggle compact={collapsed} />
                {!collapsed ? (
                  <button
                    type="button"
                    onClick={commandPalette.open}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--sinapse-border)] px-2.5 py-1 text-[11px] font-mono text-[var(--sinapse-text-secondary)] hover:border-[var(--sinapse-border-strong)] hover:text-[var(--sinapse-text-primary)]"
                    aria-label="Abrir Command Palette"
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
          {/* Topbar compacta */}
          <header className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1 pt-1">
            <div className="flex items-center gap-3 md:hidden">
              <SinapseLogo size={24} showWordmark />
            </div>

            <div className="hidden items-center gap-2.5 md:flex">
              <button
                type="button"
                onClick={commandPalette.open}
                className="flex cursor-pointer items-center gap-3 rounded-full border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)]/80 px-3.5 py-1.5 text-xs text-[var(--sinapse-text-secondary)] transition-colors hover:border-[var(--sinapse-border-strong)] hover:text-[var(--sinapse-text-primary)]"
              >
                <span>Buscar comando ou disciplina...</span>
                <kbd className="rounded border border-[var(--sinapse-border)] px-1.5 py-0.5 font-mono text-[10px]">
                  ⌘K
                </kbd>
              </button>
              <Badge tone={isAuthenticated ? 'success' : 'demo'}>
                {isAuthenticated ? 'Sincronizado · PostgreSQL' : 'Modo Demonstrativo'}
              </Badge>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="md:hidden">
                <ThemeToggle compact />
              </div>
              <MagneticButton
                size="sm"
                variant={activeTimer ? 'glass' : 'primary'}
                onClick={() => openQuickSession()}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {activeTimer ? (
                  <span className="font-mono tabular-nums">
                    {formatNetDuration(liveSeconds)}
                  </span>
                ) : (
                  <span>Iniciar sessão</span>
                )}
              </MagneticButton>
            </div>
          </header>

          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Navegação Mobile Inferior Flutuante em Liquid Glass */}
      <div className="fixed inset-x-3 bottom-3 z-40 md:hidden">
        <LiquidGlassSurface variant="nav" className="px-3 py-2">
          <nav aria-label="Navegação móvel" className="flex items-center justify-around">
            <NavLink
              to="/app"
              end
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-medium ${
                  isActive ? 'text-[var(--sinapse-accent)]' : 'text-[var(--sinapse-text-secondary)]'
                }`
              }
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Geral</span>
            </NavLink>
            <NavLink
              to="/app/sessoes"
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-medium ${
                  isActive ? 'text-[var(--sinapse-accent)]' : 'text-[var(--sinapse-text-secondary)]'
                }`
              }
            >
              <Timer className="h-4 w-4" />
              <span>Sessão</span>
            </NavLink>
            <button
              type="button"
              onClick={() => openQuickSession()}
              aria-label="Início rápido de estudo"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[var(--sinapse-accent)] text-[#09090B] shadow-lg"
            >
              <Play className="h-4 w-4 fill-current" />
            </button>
            <NavLink
              to="/app/calendario"
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-medium ${
                  isActive ? 'text-[var(--sinapse-accent)]' : 'text-[var(--sinapse-text-secondary)]'
                }`
              }
            >
              <Calendar className="h-4 w-4" />
              <span>Agenda</span>
            </NavLink>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex cursor-pointer flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-medium text-[var(--sinapse-text-secondary)]"
            >
              <Menu className="h-4 w-4" />
              <span>Mais</span>
            </button>
          </nav>
        </LiquidGlassSurface>
      </div>

      {/* Gaveta Mobile com todas as 11 seções */}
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
              <LiquidGlassSurface variant="modal" className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-semibold">Workspace Sinapse</span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-full p-1 text-[var(--sinapse-text-secondary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {WORKSPACE_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={'end' in item ? item.end : false}
                        onClick={() => setMobileMenuOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium ${
                            isActive
                              ? 'bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-accent)]'
                              : 'text-[var(--sinapse-text-secondary)]'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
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
