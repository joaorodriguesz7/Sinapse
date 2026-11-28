import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '../lib/cn';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  variant?: 'empty' | 'search' | 'error';
  compact?: boolean;
  className?: string;
}

/**
 * Estado vazio/informativo reutilizável do Design System Sinapse.
 * Diferencia ausência inicial de dados, filtro sem correspondência e erro de rede.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  variant = 'empty',
  compact = false,
  className,
}: EmptyStateProps) {
  const toneClasses =
    variant === 'error'
      ? 'border-[var(--sinapse-danger)]/25 bg-[var(--sinapse-danger-soft)] text-[var(--sinapse-danger)]'
      : variant === 'search'
        ? 'border-[var(--sinapse-warning)]/25 bg-[var(--sinapse-warning-soft)] text-[var(--sinapse-warning)]'
        : 'border-[var(--sinapse-accent)]/25 bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-accent)]';

  return (
    <motion.div
      role={variant === 'error' ? 'alert' : 'status'}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-canvas)]/45 text-center',
        compact ? 'px-4 py-6' : 'px-6 py-10',
        className,
      )}
    >
      <div
        className={cn(
          'flex items-center justify-center rounded-2xl border shadow-sm backdrop-blur-md',
          compact ? 'h-10 w-10' : 'h-12 w-12',
          toneClasses,
        )}
      >
        {icon}
      </div>

      <h3
        className={cn(
          'font-semibold tracking-tight text-[var(--sinapse-text-primary)]',
          compact ? 'mt-3 text-sm' : 'mt-4 text-base',
        )}
      >
        {title}
      </h3>
      <p
        className={cn(
          'max-w-md text-[var(--sinapse-text-secondary)] leading-relaxed',
          compact ? 'mt-1 text-xs' : 'mt-1.5 text-xs sm:text-sm',
        )}
      >
        {description}
      </p>

      {action ? <div className={cn(compact ? 'mt-3.5' : 'mt-5')}>{action}</div> : null}
    </motion.div>
  );
}
