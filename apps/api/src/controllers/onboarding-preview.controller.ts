import type { FastifyReply, FastifyRequest } from 'fastify';
import type { OnboardingPayload } from '@sinapse/shared';
import { generateOnboardingPreview } from '../services/onboarding-preview.service.js';

export async function onboardingPreviewController(
  request: FastifyRequest<{ Body: OnboardingPayload }>,
  reply: FastifyReply,
) {
  const preview = generateOnboardingPreview(request.body);
  return reply.status(200).send(preview);
}
