import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  createOnboardingCompleteController,
  onboardingPreviewController,
} from '../controllers/onboarding-preview.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import type { OnboardingRepository } from '../repositories/contracts.js';
import {
  apiErrorSchema,
  onboardingPayloadSchema,
  onboardingPreviewResponseSchema,
} from '../schemas/api.schemas.js';

export async function registerOnboardingPreviewRoutes(
  app: FastifyInstance,
  onboardingRepo?: OnboardingRepository,
): Promise<void> {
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

  if (onboardingRepo) {
    const completeController = createOnboardingCompleteController(onboardingRepo);
    typedApp.post(
      '/api/v1/onboarding/complete',
      {
        preHandler: [requireAuth],
        schema: {
          summary: 'Persiste o onboarding no PostgreSQL para o usuário autenticado',
          tags: ['Onboarding'],
          body: onboardingPayloadSchema,
          response: {
            200: onboardingPreviewResponseSchema,
            400: apiErrorSchema,
            401: apiErrorSchema,
          },
        },
      },
      (request, reply) => completeController(request as never, reply),
    );
  }
}
