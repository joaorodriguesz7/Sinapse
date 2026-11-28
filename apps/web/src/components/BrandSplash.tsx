import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SinapseLogo } from '@sinapse/ui';

const SPLASH_KEY = 'sinapse:splash-seen:v1';

/**
 * Entrada animada discreta da identidade Sinapse apenas no primeiro acesso da sessão.
 */
export function BrandSplash() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return !window.sessionStorage.getItem(SPLASH_KEY);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!visible) return;
    if (prefersReducedMotion) {
      window.sessionStorage.setItem(SPLASH_KEY, '1');
      setVisible(false);
      return;
    }

    const timer = window.setTimeout(() => {
      window.sessionStorage.setItem(SPLASH_KEY, '1');
      setVisible(false);
    }, 950);

    return () => window.clearTimeout(timer);
  }, [visible, prefersReducedMotion]);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="sinapse-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, filter: 'blur(6px)' }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--sinapse-bg-canvas)]"
          aria-hidden="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center gap-3"
          >
            <SinapseLogo size={40} showWordmark animated className="text-2xl" />
            <motion.p
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 0.72, y: 0 }}
              transition={{ delay: 0.25, duration: 0.35 }}
              className="text-center text-xs tracking-[0.18em] uppercase text-[var(--sinapse-text-secondary)]"
            >
              Domine sua rotina, supere seus limites.
            </motion.p>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
