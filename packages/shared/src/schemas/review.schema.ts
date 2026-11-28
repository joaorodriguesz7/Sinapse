import { z } from 'zod';

export const reviewStatusSchema = z.enum(['PENDING', 'COMPLETED', 'SKIPPED']);
export type ReviewStatus = z.infer<typeof reviewStatusSchema>;

export const reviewItemSchema = z.object({
  id: z.string(),
  subjectId: z.string(),
  subjectName: z.string(),
  subjectColor: z.string(),
  topicId: z.string().nullable(),
  topicTitle: z.string().nullable(),
  intervalDays: z.number().int().positive(),
  dueAt: z.string(),
  completedAt: z.string().nullable(),
  status: reviewStatusSchema,
  difficulty: z.number().int().min(1).max(4).nullable(),
  notes: z.string().nullable(),
  isOverdue: z.boolean(),
});

export type ReviewItem = z.infer<typeof reviewItemSchema>;

export const createReviewSchema = z.object({
  subjectId: z.string().min(1, 'Selecione uma disciplina'),
  topicId: z.string().nullable().optional().default(null),
  intervalDays: z.number().int().min(1).max(365).default(1),
  dueAt: z.string().datetime().optional(),
  notes: z.string().max(1000).nullable().optional().default(null),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;

export const generateTopicReviewsSchema = z.object({
  subjectId: z.string().min(1),
  topicId: z.string().min(1),
  baseDateIso: z.string().datetime().optional(),
});

export type GenerateTopicReviewsInput = z.infer<typeof generateTopicReviewsSchema>;

export const completeReviewSchema = z.object({
  difficulty: z.number().int().min(1).max(4).default(2),
  notes: z.string().max(1000).nullable().optional(),
});

export type CompleteReviewInput = z.infer<typeof completeReviewSchema>;

export const rescheduleReviewSchema = z.object({
  dueAt: z.string().datetime('Data inválida para reagendamento'),
});

export type RescheduleReviewInput = z.infer<typeof rescheduleReviewSchema>;

export const updateReviewIntervalsSchema = z.object({
  reviewIntervalsDays: z
    .array(z.number().int().min(1).max(365))
    .min(1, 'Informe ao menos um intervalo')
    .max(8),
});

export type UpdateReviewIntervalsInput = z.infer<typeof updateReviewIntervalsSchema>;

export const reviewListQuerySchema = z.object({
  status: reviewStatusSchema.optional(),
  subjectId: z.string().optional(),
});

export const reviewSummarySchema = z.object({
  pendingToday: z.number().int().nonnegative(),
  overdue: z.number().int().nonnegative(),
  upcoming7Days: z.number().int().nonnegative(),
  completedTotal: z.number().int().nonnegative(),
  intervalsDays: z.array(z.number().int().positive()),
});

export type ReviewSummary = z.infer<typeof reviewSummarySchema>;
