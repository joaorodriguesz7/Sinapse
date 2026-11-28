import { z } from 'zod';

export const apiErrorSchema = z.object({
  statusCode: z.number().int(),
  code: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
  requestId: z.string().optional(),
});

export type ApiErrorResponse = z.infer<typeof apiErrorSchema>;

export const healthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.string(),
  version: z.string(),
  timestampIso: z.string(),
  uptimeSeconds: z.number(),
  database: z.enum(['connected', 'unconfigured', 'unavailable']),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const metaResponseSchema = z.object({
  name: z.string(),
  phase: z.string(),
  environment: z.string(),
  defaultTimezone: z.string(),
  docsPath: z.string(),
  capabilities: z.object({
    demoDashboard: z.boolean(),
    onboardingPreview: z.boolean(),
    authJwtCookies: z.enum(['ready-in-phase-2', 'active']),
    aiAssistantContract: z.enum(['interface-only', 'active']),
  }),
});

export type MetaResponse = z.infer<typeof metaResponseSchema>;
