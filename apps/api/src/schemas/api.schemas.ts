import { z } from 'zod';
import {
  apiErrorSchema,
  authResponseSchema,
  authUserSchema,
  createGoalInputSchema,
  createSubjectInputSchema,
  createTopicInputSchema,
  csvImportInputSchema,
  csvImportResultSchema,
  dashboardPeriodSchema,
  dashboardSummarySchema,
  finishSessionInputSchema,
  goalItemSchema,
  healthResponseSchema,
  loginInputSchema,
  manualSessionInputSchema,
  metaResponseSchema,
  onboardingPayloadSchema,
  onboardingPreviewResponseSchema,
  registerInputSchema,
  startSessionInputSchema,
  studySessionItemSchema,
  studySessionListQuerySchema,
  subjectSummarySchema,
  topicItemSchema,
  updateGoalInputSchema,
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

export {
  apiErrorSchema,
  authResponseSchema,
  authUserSchema,
  createGoalInputSchema,
  createSubjectInputSchema,
  createTopicInputSchema,
  csvImportInputSchema,
  csvImportResultSchema,
  dashboardSummarySchema,
  finishSessionInputSchema,
  goalItemSchema,
  healthResponseSchema,
  loginInputSchema,
  manualSessionInputSchema,
  metaResponseSchema,
  onboardingPayloadSchema,
  onboardingPreviewResponseSchema,
  registerInputSchema,
  startSessionInputSchema,
  studySessionItemSchema,
  studySessionListQuerySchema,
  subjectSummarySchema,
  topicItemSchema,
  updateGoalInputSchema,
  updateSubjectInputSchema,
  updateTopicInputSchema,
};
