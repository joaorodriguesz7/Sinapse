import {
  computeNetStudySeconds,
  type ManualSessionInput,
  type StartSessionInput,
  type StudySessionItem,
  type StudyType,
} from '@sinapse/shared';
import { AppError } from '../domain/errors.js';
import type {
  StoredStudySessionRecord,
  StudySessionRepository,
  SubjectRepository,
} from '../repositories/contracts.js';

function toSessionItem(record: StoredStudySessionRecord): StudySessionItem {
  return {
    id: record.id,
    subjectId: record.subjectId,
    subjectName: record.subjectName,
    subjectColor: record.subjectColor,
    topicId: record.topicId,
    topicTitle: record.topicTitle,
    studyType: record.studyType,
    mode: record.mode,
    status: record.status,
    startedAt: record.startedAt.toISOString(),
    endedAt: record.endedAt ? record.endedAt.toISOString() : null,
    pausedAt: record.pausedAt ? record.pausedAt.toISOString() : null,
    totalPausedSeconds: record.totalPausedSeconds,
    netDurationSeconds: record.netDurationSeconds,
    pauseLog: record.pauseLog,
    notes: record.notes,
    isManual: record.isManual,
  };
}

export class StudySessionService {
  constructor(
    private readonly sessionRepo: StudySessionRepository,
    private readonly subjectRepo: SubjectRepository,
  ) {}

  async getActiveSession(userId: string): Promise<StudySessionItem | null> {
    const active = await this.sessionRepo.findActiveSession(userId);
    return active ? toSessionItem(active) : null;
  }

  async listSessions(
    userId: string,
    filters: { subjectId?: string; studyType?: StudyType; limit: number },
  ): Promise<StudySessionItem[]> {
    const rows = await this.sessionRepo.listSessions(userId, filters);
    return rows.map(toSessionItem);
  }

  async startSession(userId: string, input: StartSessionInput): Promise<StudySessionItem> {
    const existingActive = await this.sessionRepo.findActiveSession(userId);
    if (existingActive) {
      throw new AppError(
        'Já existe uma sessão de estudos em andamento ou pausada. Finalize-a antes de iniciar outra.',
        409,
        'ACTIVE_SESSION_EXISTS',
      );
    }

    const subject = await this.subjectRepo.findSubjectById(userId, input.subjectId);
    if (!subject) {
      throw new AppError('Disciplina não encontrada.', 404, 'SUBJECT_NOT_FOUND');
    }

    if (input.topicId) {
      const topic = await this.subjectRepo.findTopicById(userId, input.topicId);
      if (!topic || topic.subjectId !== input.subjectId) {
        throw new AppError('Assunto inválido para esta disciplina.', 400, 'INVALID_TOPIC');
      }
    }

    const created = await this.sessionRepo.createRunningSession(userId, {
      subjectId: input.subjectId,
      topicId: input.topicId ?? null,
      studyType: input.studyType,
      mode: input.mode === 'MANUAL' ? 'STOPWATCH' : input.mode,
      startedAt: new Date(),
      notes: input.notes?.trim() ? input.notes.trim() : null,
    });

    return toSessionItem(created);
  }

  async pauseSession(userId: string, sessionId: string): Promise<StudySessionItem> {
    const session = await this.sessionRepo.findSessionById(userId, sessionId);
    if (!session) {
      throw new AppError('Sessão não encontrada.', 404, 'SESSION_NOT_FOUND');
    }
    if (session.status !== 'RUNNING') {
      throw new AppError('Apenas sessões em andamento podem ser pausadas.', 409, 'INVALID_SESSION_STATE');
    }

    const updated = await this.sessionRepo.updateSession(userId, sessionId, {
      status: 'PAUSED',
      pausedAt: new Date(),
    });
    return toSessionItem(updated!);
  }

  async resumeSession(userId: string, sessionId: string): Promise<StudySessionItem> {
    const session = await this.sessionRepo.findSessionById(userId, sessionId);
    if (!session) {
      throw new AppError('Sessão não encontrada.', 404, 'SESSION_NOT_FOUND');
    }
    if (session.status !== 'PAUSED' || !session.pausedAt) {
      throw new AppError('Apenas sessões pausadas podem ser retomadas.', 409, 'INVALID_SESSION_STATE');
    }

    const now = new Date();
    const pausedMs = Math.max(0, now.getTime() - session.pausedAt.getTime());
    const nextPauseLog = [
      ...session.pauseLog,
      { pausedAtMs: session.pausedAt.getTime(), resumedAtMs: now.getTime() },
    ];

    const updated = await this.sessionRepo.updateSession(userId, sessionId, {
      status: 'RUNNING',
      pausedAt: null,
      pauseLog: nextPauseLog,
      totalPausedSeconds: session.totalPausedSeconds + Math.floor(pausedMs / 1000),
    });
    return toSessionItem(updated!);
  }

  async finishSession(
    userId: string,
    sessionId: string,
    notes?: string,
  ): Promise<StudySessionItem> {
    const session = await this.sessionRepo.findSessionById(userId, sessionId);
    if (!session) {
      throw new AppError('Sessão não encontrada.', 404, 'SESSION_NOT_FOUND');
    }
    if (session.status !== 'RUNNING' && session.status !== 'PAUSED') {
      throw new AppError('Esta sessão já foi finalizada.', 409, 'INVALID_SESSION_STATE');
    }

    const now = new Date();
    const activePauseMs = session.pausedAt ? session.pausedAt.getTime() : null;
    const netSeconds = computeNetStudySeconds(
      session.startedAt.getTime(),
      now.getTime(),
      session.pauseLog,
      activePauseMs,
    );

    let pauseLog = session.pauseLog;
    let totalPausedSeconds = session.totalPausedSeconds;
    if (session.pausedAt) {
      const extraPausedSec = Math.floor(
        Math.max(0, now.getTime() - session.pausedAt.getTime()) / 1000,
      );
      totalPausedSeconds += extraPausedSec;
      pauseLog = [
        ...session.pauseLog,
        { pausedAtMs: session.pausedAt.getTime(), resumedAtMs: now.getTime() },
      ];
    }

    const updated = await this.sessionRepo.updateSession(userId, sessionId, {
      status: 'COMPLETED',
      endedAt: now,
      pausedAt: null,
      pauseLog,
      totalPausedSeconds,
      netDurationSeconds: netSeconds,
      notes: notes !== undefined ? (notes.trim() || null) : session.notes,
    });
    return toSessionItem(updated!);
  }

  async createManualSession(
    userId: string,
    input: ManualSessionInput,
  ): Promise<StudySessionItem> {
    const subject = await this.subjectRepo.findSubjectById(userId, input.subjectId);
    if (!subject) {
      throw new AppError('Disciplina não encontrada.', 404, 'SUBJECT_NOT_FOUND');
    }

    if (input.topicId) {
      const topic = await this.subjectRepo.findTopicById(userId, input.topicId);
      if (!topic || topic.subjectId !== input.subjectId) {
        throw new AppError('Assunto inválido para esta disciplina.', 400, 'INVALID_TOPIC');
      }
    }

    const startedAt = new Date(input.startedAtIso);
    const endedAt = new Date(input.endedAtIso);
    const grossSeconds = Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000);
    const pausedSeconds = input.pausedMinutes * 60;

    if (pausedSeconds >= grossSeconds) {
      throw new AppError(
        'O tempo de pausa não pode ser maior ou igual à duração total da sessão.',
        400,
        'INVALID_PAUSE_DURATION',
      );
    }

    const netSeconds = grossSeconds - pausedSeconds;

    const created = await this.sessionRepo.createManualSession(userId, {
      subjectId: input.subjectId,
      topicId: input.topicId ?? null,
      studyType: input.studyType,
      startedAt,
      endedAt,
      totalPausedSeconds: pausedSeconds,
      netDurationSeconds: netSeconds,
      notes: input.notes?.trim() ? input.notes.trim() : null,
    });
    return toSessionItem(created);
  }

  async deleteSession(userId: string, sessionId: string): Promise<void> {
    const deleted = await this.sessionRepo.deleteSession(userId, sessionId);
    if (!deleted) {
      throw new AppError('Sessão não encontrada.', 404, 'SESSION_NOT_FOUND');
    }
  }
}
