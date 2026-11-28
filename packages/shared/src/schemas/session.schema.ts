import { z } from 'zod';

export const studyTypeSchema = z.enum(['THEORY', 'QUESTIONS', 'REVIEW', 'MOCK_EXAM']);
export type StudyType = z.infer<typeof studyTypeSchema>;

export const studyTimerModeSchema = z.enum(['STOPWATCH', 'POMODORO', 'MANUAL']);
export type StudyTimerMode = z.infer<typeof studyTimerModeSchema>;

export const pauseIntervalSchema = z.object({
  pausedAtMs: z.number().int().nonnegative(),
  resumedAtMs: z.number().int().nonnegative(),
});

export type PauseInterval = z.infer<typeof pauseIntervalSchema>;

export const activeTimerStateSchema = z.object({
  sessionId: z.string(),
  subjectId: z.string(),
  subjectName: z.string(),
  subjectColor: z.string(),
  topicTitle: z.string().optional().default(''),
  studyType: studyTypeSchema,
  mode: studyTimerModeSchema,
  pomodoroFocusMinutes: z.number().int().min(1).max(120).default(50),
  startedAtMs: z.number().int().nonnegative(),
  pauses: z.array(pauseIntervalSchema),
  activePauseStartedAtMs: z.number().int().nonnegative().nullable(),
  notes: z.string().max(2000).default(''),
});

export type ActiveTimerState = z.infer<typeof activeTimerStateSchema>;

/**
 * Calcula exatamente os segundos líquidos estudados a partir de timestamps reais,
 * garantindo que períodos pausados nunca sejam somados ao tempo líquido e que
 * recarregamentos da página preservem a contagem exata.
 */
export function computeNetStudySeconds(
  startedAtMs: number,
  nowMs: number,
  pauses: readonly PauseInterval[],
  activePauseStartedAtMs: number | null = null,
): number {
  const effectiveNow = activePauseStartedAtMs !== null ? Math.min(nowMs, activePauseStartedAtMs) : nowMs;
  if (effectiveNow <= startedAtMs) {
    return 0;
  }

  let completedPausedMs = 0;
  for (const pause of pauses) {
    const start = Math.max(startedAtMs, pause.pausedAtMs);
    const end = Math.min(effectiveNow, pause.resumedAtMs);
    if (end > start) {
      completedPausedMs += end - start;
    }
  }

  const netMs = Math.max(0, effectiveNow - startedAtMs - completedPausedMs);
  return Math.floor(netMs / 1000);
}
