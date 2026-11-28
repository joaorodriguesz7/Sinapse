import { z } from 'zod';

export const goalPeriodTypeSchema = z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM']);
export type GoalPeriodType = z.infer<typeof goalPeriodTypeSchema>;

export const goalMetricTypeSchema = z.enum([
  'NET_HOURS',
  'QUESTIONS_COUNT',
  'ACCURACY_PERCENT',
  'TOPIC_COMPLETION',
]);
export type GoalMetricType = z.infer<typeof goalMetricTypeSchema>;

export const createGoalInputSchema = z.object({
  title: z.string().trim().min(2, 'Informe o título da meta').max(100),
  subjectId: z.string().nullable().optional().default(null),
  periodType: goalPeriodTypeSchema,
  metricType: goalMetricTypeSchema,
  targetValue: z.number().positive('O valor alvo deve ser maior que zero').max(10_000),
  startsAtIso: z.string().optional(),
  endsAtIso: z.string().nullable().optional().default(null),
});

export type CreateGoalInput = z.infer<typeof createGoalInputSchema>;

export const updateGoalInputSchema = z.object({
  title: z.string().trim().min(2).max(100).optional(),
  targetValue: z.number().positive().max(10_000).optional(),
  currentValue: z.number().min(0).max(100_000).optional(),
  isCompleted: z.boolean().optional(),
  endsAtIso: z.string().nullable().optional(),
});

export type UpdateGoalInput = z.infer<typeof updateGoalInputSchema>;

export const goalItemSchema = z.object({
  id: z.string(),
  subjectId: z.string().nullable(),
  subjectName: z.string().nullable(),
  subjectColor: z.string().nullable(),
  title: z.string(),
  periodType: goalPeriodTypeSchema,
  metricType: goalMetricTypeSchema,
  targetValue: z.number(),
  currentValue: z.number(),
  progressPercent: z.number().min(0).max(100),
  startsAt: z.string(),
  endsAt: z.string().nullable(),
  isCompleted: z.boolean(),
  createdAt: z.string(),
});

export type GoalItem = z.infer<typeof goalItemSchema>;
