import { motion, useReducedMotion } from 'motion/react';
import { cn } from '../lib/cn';

export interface ProgressRingProps {
  progress: number; // 0 a 100
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  sublabel?: string;
  className?: string;
}

export function ProgressRing({
  progress,
  size = 76,
  strokeWidth = 6,
  color = 'var(--sinapse-accent)',
  label,
  sublabel,
  className,
}: ProgressRingProps) {
  const prefersReducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--sinapse-border-strong)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={prefersReducedMotion ? false : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      {(label || sublabel) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {label ? (
            <span className="text-sm font-semibold tabular-nums text-[var(--sinapse-text-primary)]">
              {label}
            </span>
          ) : null}
          {sublabel ? (
            <span className="text-[10px] text-[var(--sinapse-text-secondary)]">{sublabel}</span>
          ) : null}
        </div>
      )}
    </div>
  );
}
