import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
      title={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
      className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)]/80 px-3 text-xs font-medium text-[var(--sinapse-text-secondary)] transition-colors hover:border-[var(--sinapse-border-strong)] hover:text-[var(--sinapse-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sinapse-accent)]"
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5 text-[var(--sinapse-accent)]" />
      ) : (
        <Moon className="h-3.5 w-3.5 text-[var(--sinapse-accent)]" />
      )}
      {!compact ? <span>{isDark ? 'Escuro' : 'Claro'}</span> : null}
    </button>
  );
}
