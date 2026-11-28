import type {
  CompleteReviewInput,
  CreateReviewInput,
  ReviewItem,
  ReviewStatus,
  ReviewSummary,
} from '@sinapse/shared';
import { AppError } from '../domain/errors.js';
import type {
  ReviewRepository,
  StoredReviewDetailRecord,
  SubjectRepository,
} from '../repositories/contracts.js';

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfToday(): Date {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
}

function mapReview(record: StoredReviewDetailRecord, todayStart: Date): ReviewItem {
  return {
    id: record.id,
    subjectId: record.subjectId,
    subjectName: record.subjectName,
    subjectColor: record.subjectColor,
    topicId: record.topicId,
    topicTitle: record.topicTitle,
    intervalDays: record.intervalDays,
    dueAt: record.dueAt.toISOString(),
    completedAt: record.completedAt ? record.completedAt.toISOString() : null,
    status: record.status,
    difficulty: record.difficulty,
    notes: record.notes,
    isOverdue: record.status === 'PENDING' && record.dueAt < todayStart,
  };
}

export class ReviewService {
  constructor(
    private readonly reviewRepo: ReviewRepository,
    private readonly subjectRepo: SubjectRepository,
  ) {}

  async listReviews(
    userId: string,
    filters: { status?: ReviewStatus; subjectId?: string },
  ): Promise<ReviewItem[]> {
    const rows = await this.reviewRepo.listReviews(userId, filters);
    const todayStart = startOfToday();
    return rows.map((row) => mapReview(row, todayStart));
  }

  async getSummary(userId: string): Promise<ReviewSummary> {
    const [all, intervalsDays] = await Promise.all([
      this.reviewRepo.listReviews(userId, {}),
      this.reviewRepo.getReviewIntervals(userId),
    ]);

    const todayStart = startOfToday();
    const todayEnd = endOfToday();
    const weekEnd = new Date(todayEnd.getTime() + 7 * 24 * 60 * 60 * 1000);

    const pending = all.filter((r) => r.status === 'PENDING');
    const overdue = pending.filter((r) => r.dueAt < todayStart).length;
    const pendingToday = pending.filter(
      (r) => r.dueAt >= todayStart && r.dueAt <= todayEnd,
    ).length;
    const upcoming7Days = pending.filter(
      (r) => r.dueAt > todayEnd && r.dueAt <= weekEnd,
    ).length;
    const completedTotal = all.filter((r) => r.status === 'COMPLETED').length;

    return {
      pendingToday,
      overdue,
      upcoming7Days,
      completedTotal,
      intervalsDays,
    };
  }

  async createReview(userId: string, input: CreateReviewInput): Promise<ReviewItem> {
    const subj = await this.subjectRepo.findSubjectById(userId, input.subjectId);
    if (!subj) {
      throw new AppError('Disciplina não encontrada.', 404, 'SUBJECT_NOT_FOUND');
    }
    if (input.topicId) {
      const topic = await this.subjectRepo.findTopicById(userId, input.topicId);
      if (!topic || topic.subjectId !== input.subjectId) {
        throw new AppError('Assunto inválido para esta disciplina.', 400, 'INVALID_TOPIC');
      }
    }

    const created = await this.reviewRepo.createReview(userId, input);
    return mapReview(created, startOfToday());
  }

  async generateForTopic(
    userId: string,
    subjectId: string,
    topicId: string,
    baseDateIso?: string,
  ): Promise<ReviewItem[]> {
    const subj = await this.subjectRepo.findSubjectById(userId, subjectId);
    if (!subj) {
      throw new AppError('Disciplina não encontrada.', 404, 'SUBJECT_NOT_FOUND');
    }
    const topic = await this.subjectRepo.findTopicById(userId, topicId);
    if (!topic || topic.subjectId !== subjectId) {
      throw new AppError('Assunto inválido para esta disciplina.', 400, 'INVALID_TOPIC');
    }

    const [intervals, existingPending] = await Promise.all([
      this.reviewRepo.getReviewIntervals(userId),
      this.reviewRepo.listPendingByTopic(userId, topicId),
    ]);

    const existingIntervals = new Set(existingPending.map((r) => r.intervalDays));
    const baseMs = baseDateIso ? new Date(baseDateIso).getTime() : Date.now();
    const toCreate: CreateReviewInput[] = intervals
      .filter((days) => !existingIntervals.has(days))
      .map((intervalDays) => ({
        subjectId,
        topicId,
        intervalDays,
        dueAt: new Date(baseMs + intervalDays * 24 * 60 * 60 * 1000).toISOString(),
        notes: `Revisão automática (${intervalDays}d) gerada ao concluir "${topic.title}".`,
      }));

    if (toCreate.length === 0) {
      return existingPending.map((r) => mapReview(r, startOfToday()));
    }

    const created = await this.reviewRepo.createManyReviews(userId, toCreate);
    const todayStart = startOfToday();
    return created.map((r) => mapReview(r, todayStart));
  }

  async completeReview(
    userId: string,
    reviewId: string,
    input: CompleteReviewInput,
  ): Promise<{ completed: ReviewItem; reinforcement: ReviewItem | null }> {
    const completed = await this.reviewRepo.completeReview(userId, reviewId, {
      difficulty: input.difficulty,
      notes: input.notes,
    });
    if (!completed) {
      throw new AppError('Revisão não encontrada.', 404, 'REVIEW_NOT_FOUND');
    }

    let reinforcement: StoredReviewDetailRecord | null = null;
    if (input.difficulty === 4) {
      reinforcement = await this.reviewRepo.createReview(userId, {
        subjectId: completed.subjectId,
        topicId: completed.topicId,
        intervalDays: 1,
        dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        notes: 'Reforço automático 24h por dificuldade elevada.',
      });
    }

    const todayStart = startOfToday();
    return {
      completed: mapReview(completed, todayStart),
      reinforcement: reinforcement ? mapReview(reinforcement, todayStart) : null,
    };
  }

  async skipReview(userId: string, reviewId: string): Promise<ReviewItem> {
    const skipped = await this.reviewRepo.skipReview(userId, reviewId);
    if (!skipped) {
      throw new AppError('Revisão não encontrada.', 404, 'REVIEW_NOT_FOUND');
    }
    return mapReview(skipped, startOfToday());
  }

  async rescheduleReview(userId: string, reviewId: string, dueAtIso: string): Promise<ReviewItem> {
    const updated = await this.reviewRepo.rescheduleReview(userId, reviewId, new Date(dueAtIso));
    if (!updated) {
      throw new AppError('Revisão não encontrada.', 404, 'REVIEW_NOT_FOUND');
    }
    return mapReview(updated, startOfToday());
  }

  async updateIntervals(userId: string, intervalsDays: number[]): Promise<{ intervalsDays: number[] }> {
    const updated = await this.reviewRepo.updateReviewIntervals(userId, intervalsDays);
    return { intervalsDays: updated };
  }

  async deleteReview(userId: string, reviewId: string): Promise<void> {
    const deleted = await this.reviewRepo.deleteReview(userId, reviewId);
    if (!deleted) {
      throw new AppError('Revisão não encontrada.', 404, 'REVIEW_NOT_FOUND');
    }
  }
}
