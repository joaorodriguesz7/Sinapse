import type { FastifyReply, FastifyRequest } from 'fastify';
import type { OnboardingPayload } from '@sinapse/shared';
import type { OnboardingRepository } from '../repositories/contracts.js';
import {
  completeUserOnboarding,
  generateOnboardingPreview,
} from '../services/onboarding-preview.service.js';

export async function onboardingPreviewController(
  request: FastifyRequest<{ Body: OnboardingPayload }>,
  reply: FastifyReply,
) {
  const preview = generateOnboardingPreview(request.body);
  return reply.status(200).send(preview);
}

export function createOnboardingCompleteController(onboardingRepo: OnboardingRepository) {
  return async function completeOnboarding(
    request: FastifyRequest<{ Body: OnboardingPayload }>,
    reply: FastifyReply,
  ) {
    const preview = await completeUserOnboarding(
      onboardingRepo,
      request.authUser!.id,
      request.body,
    );
    return reply.status(200).send(preview);
  };
}
