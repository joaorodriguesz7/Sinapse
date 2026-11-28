import { type ButtonHTMLAttributes, type ReactNode, useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { cn } from '../lib/cn';

export interface MagneticButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'glass' | 'ghost' | 'subtle';
  size?: 'sm' | 'md' | 'lg';
  magneticStrength?: number;
  children: ReactNode;
}

const variantClasses = {
  primary:
    'bg-[var(--sinapse-accent)] text-[#09090B] font-semibold shadow-[0_12px_32px_-10px_rgba(184,166,255,0.55)] hover:brightness-105',
  glass:
    'liquid-glass liquid-glass--pill text-[var(--sinapse-text-primary)] font-medium hover:border-[var(--sinapse-border-strong)]',
  subtle:
    'bg-[var(--sinapse-bg-surface)] text-[var(--sinapse-text-primary)] border border-[var(--sinapse-border)] font-medium hover:border-[var(--sinapse-border-strong)]',
  ghost:
    'bg-transparent text-[var(--sinapse-text-secondary)] hover:text-[var(--sinapse-text-primary)] hover:bg-[var(--sinapse-accent-soft)] font-medium',
};

const sizeClasses = {
  sm: 'h-9 px-3.5 text-xs rounded-full gap-1.5',
  md: 'h-11 px-5 text-sm rounded-full gap-2',
  lg: 'h-12 px-6 text-sm sm:text-base rounded-full gap-2.5',
};

export function MagneticButton({
  variant = 'primary',
  size = 'md',
  magneticStrength = 6,
  className,
  children,
  disabled,
  onMouseMove,
  onMouseLeave,
  ...props
}: MagneticButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, { stiffness: 320, damping: 24, mass: 0.4 });
  const springY = useSpring(rawY, { stiffness: 320, damping: 24, mass: 0.4 });

  const handleMouseMove = (event: React.MouseEvent<HTMLButtonElement>) => {
    onMouseMove?.(event);
    if (disabled || prefersReducedMotion || !buttonRef.current) return;
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) return;

    const rect = buttonRef.current.getBoundingClientRect();
    const relX = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);

    rawX.set(Math.max(-1, Math.min(1, relX)) * magneticStrength);
    rawY.set(Math.max(-1, Math.min(1, relY)) * magneticStrength);
  };

  const handleMouseLeave = (event: React.MouseEvent<HTMLButtonElement>) => {
    onMouseLeave?.(event);
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.button
      ref={buttonRef}
      style={prefersReducedMotion ? undefined : { x: springX, y: springY }}
      whileTap={prefersReducedMotion || disabled ? undefined : { scale: 0.97 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      disabled={disabled}
      className={cn(
        'relative inline-flex cursor-pointer items-center justify-center whitespace-nowrap transition-all duration-200 select-none',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sinapse-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--sinapse-bg-canvas)]',
        'disabled:pointer-events-none disabled:opacity-50',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...(props as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}
