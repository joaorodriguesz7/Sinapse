import { z } from 'zod';

export const dashboardPeriodSchema = z.enum(['today', '7d', '30d', '90d']);
export type DashboardPeriod = z.infer<typeof dashboardPeriodSchema>;

export const studyTrendPointSchema = z.object({
  label: z.string(),
  dateIso: z.string(),
  netHours: z.number(),
  plannedHours: z.number(),
  questionsSolved: z.number().int(),
  accuracyPercent: z.number(),
});

export const subjectPerformanceSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
  netHours: z.number(),
  questionsSolved: z.number().int(),
  accuracyPercent: z.number(),
  completionPercent: z.number(),
});

export const dailyPlanTaskSchema = z.object({
  id: z.string(),
  subjectId: z.string(),
  subjectName: z.string(),
  subjectColor: z.string(),
  topicTitle: z.string(),
  studyType: z.enum(['THEORY', 'QUESTIONS', 'REVIEW', 'MOCK_EXAM']),
  plannedMinutes: z.number().int().positive(),
  scheduledWindow: z.string(),
  completed: z.boolean(),
});

export const upcomingReviewItemSchema = z.object({
  id: z.string(),
  subjectName: z.string(),
  subjectColor: z.string(),
  topicTitle: z.string(),
  intervalLabel: z.string(),
  dueAtLabel: z.string(),
  status: z.enum(['OVERDUE', 'TODAY', 'UPCOMING']),
});

export const examCountdownSchema = z.object({
  title: z.string(),
  institution: z.string().nullable(),
  targetDateIso: z.string(),
  daysRemaining: z.number().int(),
});

export const dashboardSummarySchema = z.object({
  isDemo: z.boolean(),
  dataSource: z.enum(['api-demo', 'local-demo', 'live']),
  period: dashboardPeriodSchema,
  timezone: z.string(),
  generatedAtIso: z.string(),
  kpis: z.object({
    netHoursToday: z.number(),
    dailyGoalHours: z.number(),
    dailyGoalProgressPercent: z.number(),
    netHoursWeek: z.number(),
    weeklyGoalHours: z.number(),
    weeklyGoalProgressPercent: z.number(),
    netHoursMonth: z.number(),
    streakDays: z.number().int(),
    totalQuestionsSolved: z.number().int(),
    accuracyPercent: z.number(),
    previousPeriodHoursDeltaPercent: z.number(),
    previousPeriodAccuracyDeltaPoints: z.number(),
  }),
  bestSubject: subjectPerformanceSummarySchema.nullable(),
  worstSubject: subjectPerformanceSummarySchema.nullable(),
  subjectsBreakdown: z.array(subjectPerformanceSummarySchema),
  trendSeries: z.array(studyTrendPointSchema),
  dailyPlan: z.array(dailyPlanTaskSchema),
  upcomingReviews: z.array(upcomingReviewItemSchema),
  examCountdown: examCountdownSchema.nullable(),
});

export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
export type DailyPlanTask = z.infer<typeof dailyPlanTaskSchema>;
export type UpcomingReviewItem = z.infer<typeof upcomingReviewItemSchema>;
export type SubjectPerformanceSummary = z.infer<typeof subjectPerformanceSummarySchema>;
export type StudyTrendPoint = z.infer<typeof studyTrendPointSchema>;
