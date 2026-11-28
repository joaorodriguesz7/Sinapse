import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'demo';
  children: ReactNode;
}

const toneClasses = {
  neutral:
    'bg-[var(--sinapse-bg-surface)] text-[var(--sinapse-text-secondary)] border-[var(--sinapse-border)]',
  accent:
    'bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-accent)] border-[var(--sinapse-accent)]/25',
  success:
    'bg-[var(--sinapse-success-soft)] text-[var(--sinapse-success)] border-[var(--sinapse-success)]/25',
  warning: 'bg-amber-500/12 text-amber-300 border-amber-400/25',
  demo: 'bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-accent)] border-[var(--sinapse-accent)]/30',
};

export function Badge({ tone = 'neutral', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-tight',
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
