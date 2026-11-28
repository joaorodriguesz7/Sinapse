import { computeNetStudySeconds, type PauseInterval } from '@sinapse/shared';

export interface SessionSnapshot {
  startedAtMs: number;
  pauses: PauseInterval[];
  activePauseStartedAtMs: number | null;
}

/**
 * Calcula duração líquida de uma sessão de estudo usando timestamps persistidos.
 * Nunca contabiliza intervalos pausados como tempo líquido.
 */
export function calculateSessionNetSeconds(
  snapshot: SessionSnapshot,
  referenceNowMs: number = Date.now(),
): number {
  return computeNetStudySeconds(
    snapshot.startedAtMs,
    referenceNowMs,
    snapshot.pauses,
    snapshot.activePauseStartedAtMs,
  );
}
