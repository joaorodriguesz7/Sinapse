import {
  computeQuestionNetScore,
  type CreateQuestionLogInput,
  type QuestionLogItem,
  type QuestionSummary,
} from '@sinapse/shared';
import { apiRequest } from './api-client';
import { loadLocalSubjects } from './subjects.service';

const DEMO_QUESTIONS_KEY = 'sinapse:demo-questions:v1';

function createInitialDemoQuestions(): QuestionLogItem[] {
  const now = Date.now();
  return [
    {
      id: 'qlog-1',
      subjectId: 'subj-const',
      subjectName: 'Direito Constitucional',
      subjectColor: '#B8A6FF',
      topicId: 'top-const-1',
      topicTitle: 'Direitos e Garantias Fundamentais',
      examBoard: 'CEBRASPE',
      format: 'TRUE_FALSE',
      totalQuestions: 50,
      correctCount: 44,
      wrongCount: 4,
      blankCount: 2,
      penaltyPerWrong: 1,
      netScore: 40,
      accuracyPct: 88,
      durationSeconds: 3200,
      solvedAt: new Date(now - 1 * 86_400_000).toISOString(),
      notes: 'Ótimo controle nas questões sobre sigilo telefônico.',
    },
    {
      id: 'qlog-2',
      subjectId: 'subj-adm',
      subjectName: 'Direito Administrativo',
      subjectColor: '#7DD3FC',
      topicId: 'top-adm-1',
      topicTitle: 'Atos Administrativos',
      examBoard: 'FGV',
      format: 'MULTIPLE_CHOICE',
      totalQuestions: 40,
      correctCount: 31,
      wrongCount: 9,
      blankCount: 0,
      penaltyPerWrong: 0,
      netScore: 31,
      accuracyPct: 78,
      durationSeconds: 2900,
      solvedAt: new Date(now - 3 * 86_400_000).toISOString(),
      notes: 'Atenção redobrada em revogação x anulação de atos vinculados.',
    },
    {
      id: 'qlog-3',
      subjectId: 'subj-port',
      subjectName: 'Português',
      subjectColor: '#86EFAC',
      topicId: null,
      topicTitle: null,
      examBoard: 'FCC',
      format: 'MULTIPLE_CHOICE',
      totalQuestions: 35,
      correctCount: 29,
      wrongCount: 6,
      blankCount: 0,
      penaltyPerWrong: 0,
      netScore: 29,
      accuracyPct: 83,
      durationSeconds: 2100,
      solvedAt: new Date(now - 6 * 86_400_000).toISOString(),
      notes: null,
    },
  ];
}

export function loadLocalQuestionLogs(): QuestionLogItem[] {
  try {
    const raw = window.localStorage.getItem(DEMO_QUESTIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as QuestionLogItem[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback
  }
  const initial = createInitialDemoQuestions();
  saveLocalQuestionLogs(initial);
  return initial;
}

function saveLocalQuestionLogs(logs: QuestionLogItem[]): void {
  try {
    window.localStorage.setItem(DEMO_QUESTIONS_KEY, JSON.stringify(logs));
  } catch {
    // Ignore
  }
}

export async function listQuestionLogs(isAuthenticated: boolean): Promise<QuestionLogItem[]> {
  if (isAuthenticated) {
    return apiRequest<QuestionLogItem[]>('/api/v1/questions');
  }
  return loadLocalQuestionLogs().sort(
    (a, b) => new Date(b.solvedAt).getTime() - new Date(a.solvedAt).getTime(),
  );
}

export async function fetchQuestionSummary(isAuthenticated: boolean): Promise<QuestionSummary> {
  if (isAuthenticated) {
    return apiRequest<QuestionSummary>('/api/v1/questions/summary');
  }
  const rows = loadLocalQuestionLogs();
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
    const board = q.examBoard?.trim() || 'Sem banca';
    const b = boardMap.get(board) ?? { totalQuestions: 0, correctCount: 0 };
    b.totalQuestions += q.totalQuestions;
    b.correctCount += q.correctCount;
    boardMap.set(board, b);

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
    byBoard: Array.from(boardMap.entries()).map(([examBoard, val]) => ({
      examBoard,
      totalQuestions: val.totalQuestions,
      correctCount: val.correctCount,
      accuracyPct:
        val.totalQuestions > 0 ? Math.round((val.correctCount / val.totalQuestions) * 100) : 0,
    })),
    bySubject: Array.from(subjectMap.values()).map((s) => ({
      ...s,
      accuracyPct: s.totalQuestions > 0 ? Math.round((s.correctCount / s.totalQuestions) * 100) : 0,
    })),
  };
}

export async function createQuestionLog(
  isAuthenticated: boolean,
  input: CreateQuestionLogInput,
): Promise<QuestionLogItem> {
  if (isAuthenticated) {
    return apiRequest<QuestionLogItem>('/api/v1/questions', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  const subjects = loadLocalSubjects();
  const subj = subjects.find((s) => s.id === input.subjectId);
  const topic = input.topicId ? subj?.topics.find((t) => t.id === input.topicId) : undefined;
  const netScore = computeQuestionNetScore(
    input.correctCount,
    input.wrongCount,
    input.penaltyPerWrong,
  );
  const accuracyPct = Math.round((input.correctCount / input.totalQuestions) * 100);

  const created: QuestionLogItem = {
    id: `qlog-${crypto.randomUUID()}`,
    subjectId: input.subjectId,
    subjectName: subj?.name ?? 'Disciplina',
    subjectColor: subj?.color ?? '#B8A6FF',
    topicId: input.topicId ?? null,
    topicTitle: topic?.title ?? null,
    examBoard: input.examBoard?.trim() || null,
    format: input.format,
    totalQuestions: input.totalQuestions,
    correctCount: input.correctCount,
    wrongCount: input.wrongCount,
    blankCount: input.blankCount,
    penaltyPerWrong: input.penaltyPerWrong,
    netScore,
    accuracyPct,
    durationSeconds: Math.max(0, input.durationMinutes * 60),
    solvedAt: input.solvedAt ?? new Date().toISOString(),
    notes: input.notes ?? null,
  };

  saveLocalQuestionLogs([created, ...loadLocalQuestionLogs()]);
  return created;
}

export async function deleteQuestionLog(
  isAuthenticated: boolean,
  logId: string,
): Promise<void> {
  if (isAuthenticated) {
    await apiRequest(`/api/v1/questions/${logId}`, { method: 'DELETE' });
    return;
  }
  saveLocalQuestionLogs(loadLocalQuestionLogs().filter((q) => q.id !== logId));
}
