import { type HTMLAttributes, type ReactNode, useEffect, useRef } from 'react';
import { cn } from '../lib/cn';

export type LiquidGlassVariant = 'floating' | 'nav' | 'modal' | 'pill' | 'control';

export interface LiquidGlassSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  variant?: LiquidGlassVariant;
  refraction?: boolean;
  reactive?: boolean;
  children: ReactNode;
}

const variantClasses: Record<LiquidGlassVariant, string> = {
  floating: 'liquid-glass rounded-3xl',
  nav: 'liquid-glass liquid-glass--nav rounded-2xl',
  modal: 'liquid-glass liquid-glass--modal rounded-3xl',
  pill: 'liquid-glass liquid-glass--pill rounded-full',
  control: 'liquid-glass liquid-glass--pill rounded-2xl',
};

/**
 * Superfície Liquid Glass multicamada (blur saturado, refração de borda,
 * realce especular e brilho cáustico reativo ao cursor sem re-renders).
 */
export function LiquidGlassSurface({
  variant = 'floating',
  refraction = true,
  reactive = true,
  className,
  children,
  onMouseMove,
  onMouseLeave,
  ...props
}: LiquidGlassSurfaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    onMouseMove?.(event);
    if (!reactive || !containerRef.current) return;

    const el = containerRef.current;
    const clientX = event.clientX;
    const clientY = event.clientY;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      const xPct = ((clientX - rect.left) / Math.max(rect.width, 1)) * 100;
      const yPct = ((clientY - rect.top) / Math.max(rect.height, 1)) * 100;
      el.style.setProperty('--glass-mx', `${xPct.toFixed(1)}%`);
      el.style.setProperty('--glass-my', `${yPct.toFixed(1)}%`);
      el.style.setProperty('--glass-hover', '1');
    });
  };

  const handleMouseLeave = (event: React.MouseEvent<HTMLDivElement>) => {
    onMouseLeave?.(event);
    if (containerRef.current) {
      containerRef.current.style.setProperty('--glass-hover', '0');
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(variantClasses[variant], 'overflow-hidden', className)}
      {...props}
    >
      {refraction ? (
        <span aria-hidden="true" className="liquid-glass__refract liquid-glass__refract--high" />
      ) : null}
      <span aria-hidden="true" className="liquid-glass__sheen" />
      {reactive ? <span aria-hidden="true" className="liquid-glass__caustic" /> : null}
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  );
}
