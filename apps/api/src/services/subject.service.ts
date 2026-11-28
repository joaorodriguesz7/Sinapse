import {
  parseSubjectsCsv,
  type CreateSubjectInput,
  type CreateTopicInput,
  type CsvImportResult,
  type SubjectSummary,
  type TopicItem,
  type UpdateSubjectInput,
  type UpdateTopicInput,
} from '@sinapse/shared';
import { AppError } from '../domain/errors.js';
import type {
  DashboardRepository,
  ReviewRepository,
  StudySessionRepository,
  SubjectRepository,
} from '../repositories/contracts.js';

export class SubjectService {
  constructor(
    private readonly subjectRepo: SubjectRepository,
    private readonly sessionRepo: StudySessionRepository,
    private readonly dashboardRepo: DashboardRepository,
    private readonly reviewRepo?: ReviewRepository,
  ) {}

  async listSubjects(userId: string): Promise<SubjectSummary[]> {
    const [subjects, allTopics, completedSessions, questionAggs] = await Promise.all([
      this.subjectRepo.listSubjects(userId),
      this.subjectRepo.listTopics(userId),
      this.sessionRepo.listCompletedSessionsSince(userId, new Date(0)),
      this.dashboardRepo.listQuestionAggregates(userId),
    ]);

    return subjects.map((subj) => {
      const subjTopics: TopicItem[] = allTopics
        .filter((t) => t.subjectId === subj.id)
        .map((t) => ({
          id: t.id,
          subjectId: t.subjectId,
          parentTopicId: t.parentTopicId,
          title: t.title,
          orderIndex: t.orderIndex,
          isCompleted: t.isCompleted,
          completedAt: t.completedAt ? t.completedAt.toISOString() : null,
        }));

      const completedTopicsCount = subjTopics.filter((t) => t.isCompleted).length;
      const completionPercent =
        subjTopics.length > 0 ? Math.round((completedTopicsCount / subjTopics.length) * 100) : 0;

      const netSeconds = completedSessions
        .filter((s) => s.subjectId === subj.id)
        .reduce((acc, s) => acc + s.netDurationSeconds, 0);

      const subjQuestions = questionAggs.filter((q) => q.subjectId === subj.id);
      const questionsSolved = subjQuestions.reduce((acc, q) => acc + q.totalQuestions, 0);
      const correctCount = subjQuestions.reduce((acc, q) => acc + q.correctCount, 0);
      const accuracyPercent =
        questionsSolved > 0 ? Math.round((correctCount / questionsSolved) * 100) : 0;

      return {
        id: subj.id,
        name: subj.name,
        color: subj.color,
        icon: subj.icon,
        priority: subj.priority,
        weight: subj.weight,
        isArchived: subj.isArchived,
        netHours: Number((netSeconds / 3600).toFixed(2)),
        questionsSolved,
        accuracyPercent,
        completionPercent,
        topicsCount: subjTopics.length,
        completedTopicsCount,
        topics: subjTopics,
      };
    });
  }

  async createSubject(userId: string, input: CreateSubjectInput): Promise<SubjectSummary> {
    const existing = await this.subjectRepo.findSubjectByName(userId, input.name);
    if (existing) {
      throw new AppError('Você já possui uma disciplina com este nome.', 409, 'SUBJECT_ALREADY_EXISTS');
    }

    const created = await this.subjectRepo.createSubject(userId, input);
    return {
      id: created.id,
      name: created.name,
      color: created.color,
      icon: created.icon,
      priority: created.priority,
      weight: created.weight,
      isArchived: created.isArchived,
      netHours: 0,
      questionsSolved: 0,
      accuracyPercent: 0,
      completionPercent: 0,
      topicsCount: 0,
      completedTopicsCount: 0,
      topics: [],
    };
  }

  async updateSubject(
    userId: string,
    subjectId: string,
    input: UpdateSubjectInput,
  ): Promise<SubjectSummary> {
    if (input.name) {
      const duplicate = await this.subjectRepo.findSubjectByName(userId, input.name);
      if (duplicate && duplicate.id !== subjectId) {
        throw new AppError('Já existe outra disciplina com este nome.', 409, 'SUBJECT_ALREADY_EXISTS');
      }
    }

    const updated = await this.subjectRepo.updateSubject(userId, subjectId, input);
    if (!updated) {
      throw new AppError('Disciplina não encontrada.', 404, 'SUBJECT_NOT_FOUND');
    }

    const all = await this.listSubjects(userId);
    const match = all.find((s) => s.id === updated.id);
    if (!match) {
      throw new AppError('Disciplina não encontrada.', 404, 'SUBJECT_NOT_FOUND');
    }
    return match;
  }

  async deleteSubject(userId: string, subjectId: string): Promise<void> {
    const deleted = await this.subjectRepo.deleteSubject(userId, subjectId);
    if (!deleted) {
      throw new AppError('Disciplina não encontrada.', 404, 'SUBJECT_NOT_FOUND');
    }
  }

  async createTopic(
    userId: string,
    subjectId: string,
    input: CreateTopicInput,
  ): Promise<TopicItem> {
    const subject = await this.subjectRepo.findSubjectById(userId, subjectId);
    if (!subject) {
      throw new AppError('Disciplina não encontrada.', 404, 'SUBJECT_NOT_FOUND');
    }

    if (input.parentTopicId) {
      const parent = await this.subjectRepo.findTopicById(userId, input.parentTopicId);
      if (!parent || parent.subjectId !== subjectId) {
        throw new AppError('Assunto pai inválido para esta disciplina.', 400, 'INVALID_PARENT_TOPIC');
      }
    }

    return this.subjectRepo.createTopic(userId, subjectId, input);
  }

  async updateTopic(
    userId: string,
    topicId: string,
    input: UpdateTopicInput,
  ): Promise<TopicItem> {
    const previous = await this.subjectRepo.findTopicById(userId, topicId);
    const updated = await this.subjectRepo.updateTopic(userId, topicId, input);
    if (!updated) {
      throw new AppError('Assunto não encontrado.', 404, 'TOPIC_NOT_FOUND');
    }

    if (this.reviewRepo && input.isCompleted === true && previous && !previous.isCompleted) {
      const existingPending = await this.reviewRepo.listPendingByTopic(userId, updated.id);
      if (existingPending.length === 0) {
        const intervals = await this.reviewRepo.getReviewIntervals(userId);
        const nowMs = Date.now();
        await this.reviewRepo.createManyReviews(
          userId,
          intervals.map((days) => ({
            subjectId: updated.subjectId,
            topicId: updated.id,
            intervalDays: days,
            dueAt: new Date(nowMs + days * 24 * 60 * 60 * 1000).toISOString(),
            notes: `Revisão automática (${days}d) gerada ao concluir "${updated.title}".`,
          })),
        );
      }
    }

    return updated;
  }

  async deleteTopic(userId: string, topicId: string): Promise<void> {
    const deleted = await this.subjectRepo.deleteTopic(userId, topicId);
    if (!deleted) {
      throw new AppError('Assunto não encontrado.', 404, 'TOPIC_NOT_FOUND');
    }
  }

  async importCsv(userId: string, csvText: string): Promise<CsvImportResult> {
    const parsed = parseSubjectsCsv(csvText);
    if (parsed.groups.length === 0) {
      throw new AppError(
        'Nenhuma disciplina válida encontrada no CSV informado.',
        400,
        'EMPTY_CSV_IMPORT',
        parsed.warnings,
      );
    }

    let subjectsCreated = 0;
    let subjectsReused = 0;
    let topicsCreated = 0;

    for (const group of parsed.groups) {
      let subject = await this.subjectRepo.findSubjectByName(userId, group.name);
      if (!subject) {
        subject = await this.subjectRepo.createSubject(userId, {
          name: group.name,
          color: group.color,
          icon: 'book',
          priority: group.priority,
          weight: group.weight,
        });
        subjectsCreated++;
      } else {
        subjectsReused++;
      }

      const existingTopics = await this.subjectRepo.listTopics(userId, subject.id);

      for (const topicNode of group.topics) {
        const parent = existingTopics.find(
          (t) => !t.parentTopicId && t.title.toLowerCase() === topicNode.title.toLowerCase(),
        );
        let parentId = parent?.id;

        if (!parentId) {
          const createdTopic = await this.subjectRepo.createTopic(userId, subject.id, {
            title: topicNode.title,
            parentTopicId: null,
          });
          parentId = createdTopic.id;
          topicsCreated++;
        }

        for (const subTitle of topicNode.subTopics) {
          const subExists = existingTopics.some(
            (t) =>
              t.parentTopicId === parentId &&
              t.title.toLowerCase() === subTitle.toLowerCase(),
          );
          if (!subExists) {
            await this.subjectRepo.createTopic(userId, subject.id, {
              title: subTitle,
              parentTopicId: parentId,
            });
            topicsCreated++;
          }
        }
      }
    }

    return {
      subjectsCreated,
      subjectsReused,
      topicsCreated,
      warnings: parsed.warnings,
    };
  }
}
