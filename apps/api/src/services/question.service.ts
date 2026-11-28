import {
  computeQuestionNetScore,
  type CreateQuestionLogInput,
  type QuestionLogItem,
  type QuestionSummary,
} from '@sinapse/shared';
import { AppError } from '../domain/errors.js';
import type {
  QuestionRepository,
  StoredQuestionLogRecord,
  SubjectRepository,
} from '../repositories/contracts.js';

function mapQuestionLog(row: StoredQuestionLogRecord): QuestionLogItem {
  const accuracyPct =
    row.totalQuestions > 0 ? Math.round((row.correctCount / row.totalQuestions) * 100) : 0;
  return {
    id: row.id,
    subjectId: row.subjectId,
    subjectName: row.subjectName,
    subjectColor: row.subjectColor,
    topicId: row.topicId,
    topicTitle: row.topicTitle,
    examBoard: row.examBoard,
    format: row.format,
    totalQuestions: row.totalQuestions,
    correctCount: row.correctCount,
    wrongCount: row.wrongCount,
    blankCount: row.blankCount,
    penaltyPerWrong: row.penaltyPerWrong,
    netScore: row.netScore,
    accuracyPct,
    durationSeconds: row.durationSeconds,
    solvedAt: row.solvedAt.toISOString(),
    notes: row.notes,
  };
}

export class QuestionService {
  constructor(
    private readonly questionRepo: QuestionRepository,
    private readonly subjectRepo: SubjectRepository,
  ) {}

  async listLogs(
    userId: string,
    filters?: { subjectId?: string; examBoard?: string },
  ): Promise<QuestionLogItem[]> {
    const rows = await this.questionRepo.listQuestionLogs(userId, filters);
    return rows.map(mapQuestionLog);
  }

  async getSummary(userId: string): Promise<QuestionSummary> {
    const rows = await this.questionRepo.listQuestionLogs(userId);
    const totalLogs = rows.length;
    const totalQuestions = rows.reduce((acc, q) => acc + q.totalQuestions, 0);
    const totalCorrect = rows.reduce((acc, q) => acc + q.correctCount, 0);
    const totalWrong = rows.reduce((acc, q) => acc + q.wrongCount, 0);
    const totalBlank = rows.reduce((acc, q) => acc + q.blankCount, 0);
    const overallAccuracyPct =
      totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
    const totalNetScore = Number(rows.reduce((acc, q) => acc + q.netScore, 0).toFixed(2));

    const boardMap = new Map<string, { totalQuestions: number; correctCount: number }>();
    const subjectMap = new Map<
      string,
      {
        subjectId: string;
        subjectName: string;
        subjectColor: string;
        totalQuestions: number;
        correctCount: number;
        netScore: number;
      }
    >();

    for (const q of rows) {
      const boardKey = q.examBoard?.trim() || 'Sem banca';
      const b = boardMap.get(boardKey) ?? { totalQuestions: 0, correctCount: 0 };
      b.totalQuestions += q.totalQuestions;
      b.correctCount += q.correctCount;
      boardMap.set(boardKey, b);

      const s = subjectMap.get(q.subjectId) ?? {
        subjectId: q.subjectId,
        subjectName: q.subjectName,
        subjectColor: q.subjectColor,
        totalQuestions: 0,
        correctCount: 0,
        netScore: 0,
      };
      s.totalQuestions += q.totalQuestions;
      s.correctCount += q.correctCount;
      s.netScore = Number((s.netScore + q.netScore).toFixed(2));
      subjectMap.set(q.subjectId, s);
    }

    return {
      totalLogs,
      totalQuestions,
      totalCorrect,
      totalWrong,
      totalBlank,
      overallAccuracyPct,
      totalNetScore,
      byBoard: Array.from(boardMap.entries()).map(([examBoard, data]) => ({
        examBoard,
        totalQuestions: data.totalQuestions,
        correctCount: data.correctCount,
        accuracyPct:
          data.totalQuestions > 0 ? Math.round((data.correctCount / data.totalQuestions) * 100) : 0,
      })),
      bySubject: Array.from(subjectMap.values()).map((s) => ({
        ...s,
        accuracyPct:
          s.totalQuestions > 0 ? Math.round((s.correctCount / s.totalQuestions) * 100) : 0,
      })),
    };
  }

  async createLog(userId: string, input: CreateQuestionLogInput): Promise<QuestionLogItem> {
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

    const netScore = computeQuestionNetScore(
      input.correctCount,
      input.wrongCount,
      input.penaltyPerWrong,
    );
    const created = await this.questionRepo.createQuestionLog(userId, {
      ...input,
      netScore,
    });
    return mapQuestionLog(created);
  }

  async deleteLog(userId: string, logId: string): Promise<void> {
    const deleted = await this.questionRepo.deleteQuestionLog(userId, logId);
    if (!deleted) {
      throw new AppError('Registro de questões não encontrado.', 404, 'QUESTION_LOG_NOT_FOUND');
    }
  }
}
