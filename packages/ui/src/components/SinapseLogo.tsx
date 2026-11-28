import { motion, useReducedMotion } from 'motion/react';
import { cn } from '../lib/cn';

export interface SinapseLogoProps {
  size?: number;
  showWordmark?: boolean;
  animated?: boolean;
  className?: string;
}

/**
 * Logotipo original Sinapse: dois nós neurais conectados por um arco sináptico em "S".
 */
export function SinapseLogo({
  size = 28,
  showWordmark = true,
  animated = false,
  className,
}: SinapseLogoProps) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = animated && !prefersReducedMotion;

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className="relative flex items-center justify-center rounded-xl border border-[var(--sinapse-border-strong)] bg-[var(--sinapse-bg-surface)] shadow-sm"
        style={{ width: size + 8, height: size + 8 }}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="sinapse-logo-grad" x1="5" y1="6" x2="27" y2="26" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#B8A6FF" />
              <stop offset="100%" stopColor="#86EFAC" />
            </linearGradient>
          </defs>
          <motion.path
            d="M21.5 8.5C18.5 6.5 11.5 6.8 10.5 11.5C9.5 16.2 22.5 15.8 21.5 20.5C20.5 25.2 13.5 25.5 10.5 23.5"
            stroke="url(#sinapse-logo-grad)"
            strokeWidth="2.3"
            strokeLinecap="round"
            initial={shouldAnimate ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.circle
            cx="22"
            cy="8.5"
            r="2.4"
            fill="#B8A6FF"
            initial={shouldAnimate ? { scale: 0, opacity: 0 } : false}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.35, delay: shouldAnimate ? 0.45 : 0 }}
          />
          <motion.circle
            cx="10"
            cy="23.5"
            r="2.4"
            fill="#86EFAC"
            initial={shouldAnimate ? { scale: 0, opacity: 0 } : false}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.35, delay: shouldAnimate ? 0.65 : 0 }}
          />
        </svg>
      </span>
      {showWordmark ? (
        <span className="font-semibold tracking-[-0.025em] text-[var(--sinapse-text-primary)]">
          Sinapse
        </span>
      ) : null}
    </span>
  );
}
