import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useReducedMotion } from 'motion/react';
import { Flame, RotateCcw, Sparkles, Timer } from 'lucide-react';
import { LiquidGlassSurface } from '@sinapse/ui';

/**
 * Artefatos flutuantes ao redor da seção hero (inspirados na composição espacial do Cosmos).
 * Utiliza gsap.context() com limpeza garantida e respeita prefers-reduced-motion.
 */
export function HeroFloatingArtifacts() {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion || !containerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.to('.sinapse-float-a', {
        y: -12,
        x: 5,
        rotation: 0.8,
        duration: 4.2,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      });

      gsap.to('.sinapse-float-b', {
        y: 11,
        x: -6,
        rotation: -0.7,
        duration: 4.8,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      });

      gsap.to('.sinapse-float-c', {
        y: -9,
        x: -4,
        duration: 3.8,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      });
    }, containerRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block"
    >
      {/* Artefato Superior Esquerdo — Horas Líquidas */}
      <div className="sinapse-float-a pointer-events-auto absolute top-28 left-[4%] w-52">
        <LiquidGlassSurface variant="pill" className="rounded-2xl p-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-accent)]">
              <Timer className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] text-[var(--sinapse-text-secondary)]">Horas líquidas</p>
              <p className="font-mono text-sm font-semibold tabular-nums text-[var(--sinapse-text-primary)]">
                03h 42m hoje
              </p>
            </div>
          </div>
        </LiquidGlassSurface>
      </div>

      {/* Artefato Superior Direito — Sequência */}
      <div className="sinapse-float-b pointer-events-auto absolute top-32 right-[5%] w-48">
        <LiquidGlassSurface variant="pill" className="rounded-2xl p-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--sinapse-success-soft)] text-[var(--sinapse-success)]">
              <Flame className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] text-[var(--sinapse-text-secondary)]">Constância</p>
              <p className="font-mono text-sm font-semibold tabular-nums text-[var(--sinapse-text-primary)]">
                14 dias ativos
              </p>
            </div>
          </div>
        </LiquidGlassSurface>
      </div>

      {/* Artefato Inferior Esquerdo — Revisão Espaçada */}
      <div className="sinapse-float-c pointer-events-auto absolute top-[460px] left-[6%] w-56">
        <LiquidGlassSurface variant="pill" className="rounded-2xl p-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-accent)]">
              <RotateCcw className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] text-[var(--sinapse-text-secondary)]">Revisão 24h · 7d · 15d</p>
              <p className="text-xs font-medium text-[var(--sinapse-text-primary)]">
                Dir. Constitucional · 86%
              </p>
            </div>
          </div>
        </LiquidGlassSurface>
      </div>

      {/* Artefato Inferior Direito — Ciclo Ponderado */}
      <div className="sinapse-float-a pointer-events-auto absolute top-[475px] right-[6%] w-52">
        <LiquidGlassSurface variant="pill" className="rounded-2xl p-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] text-[var(--sinapse-text-secondary)]">Próximo do ciclo</p>
              <p className="text-xs font-medium text-[var(--sinapse-text-primary)]">
                Raciocínio Lógico · 50m
              </p>
            </div>
          </div>
        </LiquidGlassSurface>
      </div>
    </div>
  );
}
