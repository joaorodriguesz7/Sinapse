import { motion, useReducedMotion } from 'motion/react';
import { cn } from '../lib/cn';

export interface SinapseLogoProps {
  size?: number;
  showWordmark?: boolean;
  animated?: boolean;
  logoSrc?: string;
  className?: string;
}

/**
 * Logotipo oficial Sinapse: emblema tridimensional translúcido em Liquid Glass.
 */
export function SinapseLogo({
  size = 28,
  showWordmark = true,
  animated = false,
  logoSrc = '/sinapse-logo.png',
  className,
}: SinapseLogoProps) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = animated && !prefersReducedMotion;

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className="relative flex items-center justify-center overflow-hidden rounded-xl border border-[var(--sinapse-border-strong)] bg-[var(--sinapse-bg-surface)] shadow-sm"
        style={{ width: size + 10, height: size + 10 }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(184, 166, 255, 0.22), transparent 72%)',
          }}
        />
        <motion.img
          src={logoSrc}
          width={size + 2}
          height={size + 2}
          alt={showWordmark ? '' : 'Sinapse'}
          aria-hidden={showWordmark ? true : undefined}
          draggable={false}
          className="relative z-10 object-contain drop-shadow-[0_2px_10px_rgba(184,166,255,0.45)]"
          initial={shouldAnimate ? { scale: 0.82, rotate: -14, opacity: 0 } : false}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        />
      </span>
      {showWordmark ? (
        <span className="font-semibold tracking-[-0.025em] text-[var(--sinapse-text-primary)]">
          Sinapse
        </span>
      ) : null}
    </span>
  );
}
