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

export const sessionStatusSchema = z.enum(['RUNNING', 'PAUSED', 'COMPLETED', 'CANCELLED']);
export type SessionStatus = z.infer<typeof sessionStatusSchema>;

export const startSessionInputSchema = z.object({
  subjectId: z.string().min(1, 'Selecione uma disciplina'),
  topicId: z.string().nullable().optional().default(null),
  studyType: studyTypeSchema.default('THEORY'),
  mode: studyTimerModeSchema.default('POMODORO'),
  notes: z.string().max(2000).optional().default(''),
});

export type StartSessionInput = z.infer<typeof startSessionInputSchema>;

export const finishSessionInputSchema = z.object({
  notes: z.string().max(2000).optional(),
});

export const manualSessionInputSchema = z
  .object({
    subjectId: z.string().min(1, 'Selecione uma disciplina'),
    topicId: z.string().nullable().optional().default(null),
    studyType: studyTypeSchema.default('THEORY'),
    startedAtIso: z.string().datetime('Data/hora inicial inválida'),
    endedAtIso: z.string().datetime('Data/hora final inválida'),
    pausedMinutes: z.number().int().min(0).max(720).default(0),
    notes: z.string().max(2000).optional().default(''),
  })
  .refine((data) => new Date(data.endedAtIso).getTime() > new Date(data.startedAtIso).getTime(), {
    message: 'O horário de término deve ser posterior ao início',
    path: ['endedAtIso'],
  });

export type ManualSessionInput = z.infer<typeof manualSessionInputSchema>;

export const studySessionItemSchema = z.object({
  id: z.string(),
  subjectId: z.string(),
  subjectName: z.string(),
  subjectColor: z.string(),
  topicId: z.string().nullable(),
  topicTitle: z.string().nullable(),
  studyType: studyTypeSchema,
  mode: studyTimerModeSchema,
  status: sessionStatusSchema,
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  pausedAt: z.string().nullable(),
  totalPausedSeconds: z.number().int().nonnegative(),
  netDurationSeconds: z.number().int().nonnegative(),
  pauseLog: z.array(pauseIntervalSchema),
  notes: z.string().nullable(),
  isManual: z.boolean(),
});

export type StudySessionItem = z.infer<typeof studySessionItemSchema>;

export const studySessionListQuerySchema = z.object({
  subjectId: z.string().optional(),
  studyType: studyTypeSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(40),
});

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
