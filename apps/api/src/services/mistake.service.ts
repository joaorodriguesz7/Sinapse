import type {
  CreateMistakeNoteInput,
  MistakeNoteItem,
  UpdateMistakeNoteInput,
} from '@sinapse/shared';
import { AppError } from '../domain/errors.js';
import type {
  MistakeRepository,
  QuestionRepository,
  StoredMistakeNoteRecord,
  SubjectRepository,
} from '../repositories/contracts.js';

function mapMistakeNote(row: StoredMistakeNoteRecord): MistakeNoteItem {
  return {
    id: row.id,
    subjectId: row.subjectId,
    subjectName: row.subjectName,
    subjectColor: row.subjectColor,
    topicId: row.topicId,
    topicTitle: row.topicTitle,
    questionLogId: row.questionLogId,
    title: row.title,
    errorReason: row.errorReason,
    correction: row.correction,
    isResolved: row.isResolved,
    resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class MistakeService {
  constructor(
    private readonly mistakeRepo: MistakeRepository,
    private readonly subjectRepo: SubjectRepository,
    private readonly questionRepo: QuestionRepository,
  ) {}

  async listNotes(
    userId: string,
    filters?: { subjectId?: string; isResolved?: boolean },
  ): Promise<MistakeNoteItem[]> {
    const rows = await this.mistakeRepo.listMistakeNotes(userId, filters);
    return rows.map(mapMistakeNote);
  }

  async createNote(userId: string, input: CreateMistakeNoteInput): Promise<MistakeNoteItem> {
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
    if (input.questionLogId) {
      const qlog = await this.questionRepo.findQuestionLogById(userId, input.questionLogId);
      if (!qlog) {
        throw new AppError('Registro de questões vinculado não encontrado.', 404, 'QUESTION_LOG_NOT_FOUND');
      }
    }

    const created = await this.mistakeRepo.createMistakeNote(userId, input);
    return mapMistakeNote(created);
  }

  async updateNote(
    userId: string,
    noteId: string,
    input: UpdateMistakeNoteInput,
  ): Promise<MistakeNoteItem> {
    const updated = await this.mistakeRepo.updateMistakeNote(userId, noteId, input);
    if (!updated) {
      throw new AppError('Anotação do caderno de erros não encontrada.', 404, 'MISTAKE_NOTE_NOT_FOUND');
    }
    return mapMistakeNote(updated);
  }

  async deleteNote(userId: string, noteId: string): Promise<void> {
    const deleted = await this.mistakeRepo.deleteMistakeNote(userId, noteId);
    if (!deleted) {
      throw new AppError('Anotação do caderno de erros não encontrada.', 404, 'MISTAKE_NOTE_NOT_FOUND');
    }
  }
}
