import type { FastifyReply, FastifyRequest } from 'fastify';
import type {
  CompleteReviewInput,
  CreateReviewInput,
  GenerateTopicReviewsInput,
  RescheduleReviewInput,
  ReviewStatus,
  UpdateReviewIntervalsInput,
} from '@sinapse/shared';
import type { ReviewService } from '../services/review.service.js';

export function createReviewController(reviewService: ReviewService) {
  return {
    async list(
      request: FastifyRequest<{ Querystring: { status?: ReviewStatus; subjectId?: string } }>,
      reply: FastifyReply,
    ) {
      const items = await reviewService.listReviews(request.authUser!.id, request.query);
      return reply.status(200).send(items);
    },

    async summary(request: FastifyRequest, reply: FastifyReply) {
      const summary = await reviewService.getSummary(request.authUser!.id);
      return reply.status(200).send(summary);
    },

    async create(request: FastifyRequest<{ Body: CreateReviewInput }>, reply: FastifyReply) {
      const created = await reviewService.createReview(request.authUser!.id, request.body);
      return reply.status(201).send(created);
    },

    async generateForTopic(
      request: FastifyRequest<{ Body: GenerateTopicReviewsInput }>,
      reply: FastifyReply,
    ) {
      const items = await reviewService.generateForTopic(
        request.authUser!.id,
        request.body.subjectId,
        request.body.topicId,
        request.body.baseDateIso,
      );
      return reply.status(201).send(items);
    },

    async complete(
      request: FastifyRequest<{ Params: { id: string }; Body: CompleteReviewInput }>,
      reply: FastifyReply,
    ) {
      const result = await reviewService.completeReview(
        request.authUser!.id,
        request.params.id,
        request.body,
      );
      return reply.status(200).send(result);
    },

    async skip(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
      const skipped = await reviewService.skipReview(request.authUser!.id, request.params.id);
      return reply.status(200).send(skipped);
    },

    async reschedule(
      request: FastifyRequest<{ Params: { id: string }; Body: RescheduleReviewInput }>,
      reply: FastifyReply,
    ) {
      const updated = await reviewService.rescheduleReview(
        request.authUser!.id,
        request.params.id,
        request.body.dueAt,
      );
      return reply.status(200).send(updated);
    },

    async updateIntervals(
      request: FastifyRequest<{ Body: UpdateReviewIntervalsInput }>,
      reply: FastifyReply,
    ) {
      const result = await reviewService.updateIntervals(
        request.authUser!.id,
        request.body.reviewIntervalsDays,
      );
      return reply.status(200).send(result);
    },

    async remove(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
      await reviewService.deleteReview(request.authUser!.id, request.params.id);
      return reply.status(200).send({ ok: true });
    },
  };
}
