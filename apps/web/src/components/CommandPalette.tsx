import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  Compass,
  LayoutDashboard,
  Play,
  Repeat,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  SunMoon,
  Target,
  Timer,
} from 'lucide-react';
import { LiquidGlassSurface } from '@sinapse/ui';
import { useTheme } from '@/contexts/ThemeContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const { toggleTheme, theme } = useTheme();
  const { openQuickSession } = useWorkspace();
  const [query, setQuery] = useState('');

  const items = useMemo(
    () => [
      {
        id: 'action-start-session',
        group: 'Ações rápidas',
        label: 'Iniciar sessão de estudos agora',
        shortcut: 'S',
        icon: Play,
        action: () => {
          onClose();
          openQuickSession();
        },
      },
      {
        id: 'action-theme',
        group: 'Ações rápidas',
        label: theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro',
        shortcut: 'T',
        icon: SunMoon,
        action: () => {
          toggleTheme();
          onClose();
        },
      },
      {
        id: 'action-onboarding',
        group: 'Ações rápidas',
        label: 'Ajustar objetivo e metas iniciais',
        shortcut: 'O',
        icon: Sparkles,
        action: () => {
          onClose();
          navigate('/onboarding');
        },
      },
      { id: 'nav-overview', group: 'Navegação principal', label: 'Início', icon: LayoutDashboard, action: () => { onClose(); navigate('/app'); } },
      { id: 'nav-planning', group: 'Navegação principal', label: 'Planejamento (Agenda, Ciclo e Metas)', icon: Calendar, action: () => { onClose(); navigate('/app/planejamento'); } },
      { id: 'nav-subjects', group: 'Navegação principal', label: 'Disciplinas e Assuntos', icon: BookOpen, action: () => { onClose(); navigate('/app/disciplinas'); } },
      { id: 'nav-reviews', group: 'Navegação principal', label: 'Revisões espaçadas', icon: RotateCcw, action: () => { onClose(); navigate('/app/revisoes'); } },
      { id: 'nav-analytics', group: 'Navegação principal', label: 'Desempenho e Estatísticas', icon: BarChart3, action: () => { onClose(); navigate('/app/desempenho'); } },
      { id: 'nav-cycle', group: 'Atalhos diretos', label: 'Ciclo de estudos', icon: Repeat, action: () => { onClose(); navigate('/app/planejamento?tab=cycle'); } },
      { id: 'nav-goals', group: 'Atalhos diretos', label: 'Metas de estudo', icon: Target, action: () => { onClose(); navigate('/app/planejamento?tab=goals'); } },
      { id: 'nav-questions', group: 'Atalhos diretos', label: 'Questões e simulados', icon: CheckSquare, action: () => { onClose(); navigate('/app/desempenho?tab=questions'); } },
      { id: 'nav-mistakes', group: 'Atalhos diretos', label: 'Caderno de erros', icon: AlertTriangle, action: () => { onClose(); navigate('/app/desempenho?tab=mistakes'); } },
      { id: 'nav-sessions', group: 'Atalhos diretos', label: 'Cronômetro completo e histórico', icon: Timer, action: () => { onClose(); navigate('/app/sessoes'); } },
      { id: 'nav-settings', group: 'Conta', label: 'Configurações', icon: Settings, action: () => { onClose(); navigate('/app/configuracoes'); } },
      { id: 'nav-landing', group: 'Conta', label: 'Página inicial do Sinapse', icon: Compass, action: () => { onClose(); navigate('/'); } },
    ],
    [navigate, onClose, openQuickSession, theme, toggleTheme],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q),
    );
  }, [items, query]);

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[14vh] backdrop-blur-sm"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Busca rápida do Sinapse"
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <LiquidGlassSurface variant="modal" className="w-full">
              <div className="flex items-center gap-3 border-b border-[var(--sinapse-border)] px-4 py-3.5">
                <Search className="h-4 w-4 text-[var(--sinapse-accent)]" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ir para módulo, iniciar sessão ou alternar tema..."
                  className="w-full bg-transparent text-sm text-[var(--sinapse-text-primary)] placeholder:text-[var(--sinapse-text-muted)] focus:outline-none"
                />
                <kbd className="rounded-md border border-[var(--sinapse-border)] px-1.5 py-0.5 text-[10px] text-[var(--sinapse-text-secondary)]">
                  ESC
                </kbd>
              </div>

              <div className="max-h-[360px] overflow-y-auto p-2">
                {filtered.length === 0 ? (
                  <p className="px-3 py-8 text-center text-sm text-[var(--sinapse-text-secondary)]">
                    Nenhum resultado encontrado para "{query}".
                  </p>
                ) : (
                  filtered.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={item.action}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-[var(--sinapse-text-primary)] transition-colors hover:bg-[var(--sinapse-accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sinapse-accent)]"
                      >
                        <span className="flex items-center gap-3">
                          <Icon className="h-4 w-4 text-[var(--sinapse-text-secondary)]" />
                          <span>{item.label}</span>
                        </span>
                        <span className="text-[10px] text-[var(--sinapse-text-muted)]">
                          {item.group}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </LiquidGlassSurface>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
