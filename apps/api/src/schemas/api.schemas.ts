import { z } from 'zod';
import {
  advanceStudyCycleSchema,
  analyticsQuerySchema,
  analyticsResponseSchema,
  apiErrorSchema,
  authResponseSchema,
  authUserSchema,
  calendarEventItemSchema,
  calendarRangeQuerySchema,
  calendarSummarySchema,
  completeReviewSchema,
  createCalendarEventSchema,
  createGoalInputSchema,
  createMistakeNoteSchema,
  createQuestionLogSchema,
  createReviewSchema,
  createStudyCycleSchema,
  createSubjectInputSchema,
  createTopicInputSchema,
  csvImportInputSchema,
  csvImportResultSchema,
  dashboardPeriodSchema,
  dashboardSummarySchema,
  finishSessionInputSchema,
  generateTopicReviewsSchema,
  goalItemSchema,
  healthResponseSchema,
  loginInputSchema,
  manualSessionInputSchema,
  metaResponseSchema,
  mistakeNoteItemSchema,
  onboardingPayloadSchema,
  onboardingPreviewResponseSchema,
  questionLogItemSchema,
  questionSummarySchema,
  registerInputSchema,
  rescheduleReviewSchema,
  reviewItemSchema,
  reviewListQuerySchema,
  reviewSummarySchema,
  startSessionInputSchema,
  studyCycleSchema,
  studySessionItemSchema,
  studySessionListQuerySchema,
  subjectSummarySchema,
  topicItemSchema,
  updateCalendarEventSchema,
  updateGoalInputSchema,
  updateMistakeNoteSchema,
  updateReviewIntervalsSchema,
  updateStudyCycleSchema,
  updateSubjectInputSchema,
  updateTopicInputSchema,
} from '@sinapse/shared';

export const dashboardDemoQuerySchema = z.object({
  period: dashboardPeriodSchema.default('7d'),
});

export const idParamSchema = z.object({
  id: z.string().min(1),
});

export const subjectIdParamSchema = z.object({
  subjectId: z.string().min(1),
});

export const topicIdParamSchema = z.object({
  topicId: z.string().min(1),
});

export const okResponseSchema = z.object({
  ok: z.boolean(),
});

export const rescheduleOverdueBodySchema = z.object({
  targetStartIso: z.string().datetime().optional(),
});

export const rescheduleOverdueResponseSchema = z.object({
  rescheduledCount: z.number().int().nonnegative(),
  events: z.array(calendarEventItemSchema),
});

export const completeReviewResponseSchema = z.object({
  completed: reviewItemSchema,
  reinforcement: reviewItemSchema.nullable(),
});

export const reviewIntervalsResponseSchema = z.object({
  intervalsDays: z.array(z.number().int().positive()),
});

export const questionQuerySchema = z.object({
  subjectId: z.string().optional(),
  examBoard: z.string().optional(),
});

export const mistakeQuerySchema = z.object({
  subjectId: z.string().optional(),
  isResolved: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export {
  advanceStudyCycleSchema,
  analyticsQuerySchema,
  analyticsResponseSchema,
  apiErrorSchema,
  authResponseSchema,
  authUserSchema,
  calendarEventItemSchema,
  calendarRangeQuerySchema,
  calendarSummarySchema,
  completeReviewSchema,
  createCalendarEventSchema,
  createGoalInputSchema,
  createMistakeNoteSchema,
  createQuestionLogSchema,
  createReviewSchema,
  createStudyCycleSchema,
  createSubjectInputSchema,
  createTopicInputSchema,
  csvImportInputSchema,
  csvImportResultSchema,
  dashboardSummarySchema,
  finishSessionInputSchema,
  generateTopicReviewsSchema,
  goalItemSchema,
  healthResponseSchema,
  loginInputSchema,
  manualSessionInputSchema,
  metaResponseSchema,
  mistakeNoteItemSchema,
  onboardingPayloadSchema,
  onboardingPreviewResponseSchema,
  questionLogItemSchema,
  questionSummarySchema,
  registerInputSchema,
  rescheduleReviewSchema,
  reviewItemSchema,
  reviewListQuerySchema,
  reviewSummarySchema,
  startSessionInputSchema,
  studyCycleSchema,
  studySessionItemSchema,
  studySessionListQuerySchema,
  subjectSummarySchema,
  topicItemSchema,
  updateCalendarEventSchema,
  updateGoalInputSchema,
  updateMistakeNoteSchema,
  updateReviewIntervalsSchema,
  updateStudyCycleSchema,
  updateSubjectInputSchema,
  updateTopicInputSchema,
};
