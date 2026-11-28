import { z } from 'zod';
import {
  apiErrorSchema,
  dashboardPeriodSchema,
  dashboardSummarySchema,
  healthResponseSchema,
  metaResponseSchema,
  onboardingPayloadSchema,
  onboardingPreviewResponseSchema,
} from '@sinapse/shared';

export const dashboardDemoQuerySchema = z.object({
  period: dashboardPeriodSchema.default('7d'),
});

export {
  apiErrorSchema,
  dashboardSummarySchema,
  healthResponseSchema,
  metaResponseSchema,
  onboardingPayloadSchema,
  onboardingPreviewResponseSchema,
};
