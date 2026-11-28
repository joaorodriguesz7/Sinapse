import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { onboardingPreviewController } from '../controllers/onboarding-preview.controller.js';
import {
  apiErrorSchema,
  onboardingPayloadSchema,
  onboardingPreviewResponseSchema,
} from '../schemas/api.schemas.js';

export async function registerOnboardingPreviewRoutes(app: FastifyInstance): Promise<void> {
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.post(
    '/api/v1/onboarding/preview',
    {
      schema: {
        summary: 'Calcula uma distribuição inicial personalizada a partir do onboarding',
        tags: ['Onboarding'],
        body: onboardingPayloadSchema,
        response: {
          200: onboardingPreviewResponseSchema,
          400: apiErrorSchema,
        },
      },
    },
    onboardingPreviewController,
  );
}
