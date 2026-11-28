import type { HTMLAttributes } from 'react';
import { cn } from '../lib/cn';

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-xl bg-[var(--sinapse-bg-surface)]/80 border border-[var(--sinapse-border)]',
        className,
      )}
      {...props}
    />
  );
}
