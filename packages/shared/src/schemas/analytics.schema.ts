import { z } from 'zod';

export const analyticsPeriodSchema = z.enum(['7d', '30d', '90d', 'all']);
export type AnalyticsPeriod = z.infer<typeof analyticsPeriodSchema>;

export const analyticsQuerySchema = z.object({
  period: analyticsPeriodSchema.default('30d'),
});

export const analyticsResponseSchema = z.object({
  period: analyticsPeriodSchema,
  hoursEvolution: z.array(
    z.object({
      dateIso: z.string(),
      label: z.string(),
      plannedHours: z.number().nonnegative(),
      actualHours: z.number().nonnegative(),
    }),
  ),
  hoursBySubject: z.array(
    z.object({
      subjectId: z.string(),
      subjectName: z.string(),
      color: z.string(),
      hours: z.number().nonnegative(),
      targetHours: z.number().nonnegative(),
    }),
  ),
  timeDistribution: z.array(
    z.object({
      subjectId: z.string(),
      subjectName: z.string(),
      color: z.string(),
      minutes: z.number().int().nonnegative(),
      percentage: z.number().nonnegative(),
    }),
  ),
  consistencyHeatmap: z.array(
    z.object({
      dateIso: z.string(),
      minutes: z.number().int().nonnegative(),
      level: z.number().int().min(0).max(4),
    }),
  ),
  subjectRadar: z.array(
    z.object({
      subjectName: z.string(),
      masteryPct: z.number().min(0).max(100),
      accuracyPct: z.number().min(0).max(100),
      hoursScore: z.number().min(0).max(100),
    }),
  ),
  accuracyEvolution: z.array(
    z.object({
      dateIso: z.string(),
      label: z.string(),
      accuracyPct: z.number().min(0).max(100),
      questionsCount: z.number().int().nonnegative(),
    }),
  ),
  plannedVsActual: z.object({
    plannedMinutes: z.number().int().nonnegative(),
    actualMinutes: z.number().int().nonnegative(),
    adherencePct: z.number().nonnegative(),
    sessionsCount: z.number().int().nonnegative(),
    reviewsCompleted: z.number().int().nonnegative(),
    reviewsPending: z.number().int().nonnegative(),
  }),
  completedGoalsHistory: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      targetLabel: z.string(),
      completedAt: z.string(),
    }),
  ),
  productivityIndicators: z.object({
    avgSessionMinutes: z.number().nonnegative(),
    longestStreakDays: z.number().int().nonnegative(),
    currentStreakDays: z.number().int().nonnegative(),
    questionsPerHour: z.number().nonnegative(),
    resolvedMistakesRatePct: z.number().min(0).max(100),
    totalNetHours: z.number().nonnegative(),
  }),
  studyTypeDistribution: z.array(
    z.object({
      studyType: z.string(),
      label: z.string(),
      minutes: z.number().int().nonnegative(),
      percentage: z.number().nonnegative(),
    }),
  ),
});

export type AnalyticsResponse = z.infer<typeof analyticsResponseSchema>;
