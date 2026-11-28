import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface SurfaceCardProps extends HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  interactive?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const paddingClasses = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-7',
};

/**
 * Superfície editorial fosca para o Bento Grid e leitura prolongada.
 * Mantém contraste físico contra os elementos flutuantes em Liquid Glass.
 */
export function SurfaceCard({
  elevated = false,
  interactive = false,
  padding = 'md',
  className,
  children,
  ...props
}: SurfaceCardProps) {
  return (
    <div
      className={cn(
        'relative rounded-2xl border border-[var(--sinapse-border)] transition-colors duration-200',
        elevated ? 'bg-[var(--sinapse-bg-surface)]' : 'bg-[var(--sinapse-bg-secondary)]',
        interactive &&
          'hover:border-[var(--sinapse-border-strong)] hover:bg-[var(--sinapse-bg-surface)]',
        paddingClasses[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
