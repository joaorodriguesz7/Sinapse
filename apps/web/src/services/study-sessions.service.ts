import {
  computeNetStudySeconds,
  type ManualSessionInput,
  type StartSessionInput,
  type StudySessionItem,
  type StudyType,
} from '@sinapse/shared';
import { apiRequest } from './api-client';
import { loadLocalSubjects } from './subjects.service';

const DEMO_ACTIVE_SESSION_KEY = 'sinapse:demo-active-session:v2';
const DEMO_SESSIONS_HISTORY_KEY = 'sinapse:demo-sessions-history:v2';

function createInitialDemoHistory(): StudySessionItem[] {
  const now = Date.now();
  return [
    {
      id: 'demo-sess-1',
      subjectId: 'subj-const',
      subjectName: 'Direito Constitucional',
      subjectColor: '#B8A6FF',
      topicId: 'top-const-3',
      topicTitle: 'Controle de Constitucionalidade (ADI, ADC, ADPF)',
      studyType: 'THEORY',
      mode: 'POMODORO',
      status: 'COMPLETED',
      startedAt: new Date(now - 5 * 3_600_000).toISOString(),
      endedAt: new Date(now - 4 * 3_600_000).toISOString(),
      pausedAt: null,
      totalPausedSeconds: 300,
      netDurationSeconds: 3300,
      pauseLog: [],
      notes: 'Leitura comentada da Lei 9.868/99 e jurisprudência do STF.',
      isManual: false,
    },
    {
      id: 'demo-sess-2',
      subjectId: 'subj-rlm',
      subjectName: 'Raciocínio Lógico',
      subjectColor: '#FCD34D',
      topicId: 'top-rlm-1',
      topicTitle: 'Probabilidade Condicional e Análise Combinatória',
      studyType: 'QUESTIONS',
      mode: 'STOPWATCH',
      status: 'COMPLETED',
      startedAt: new Date(now - 26 * 3_600_000).toISOString(),
      endedAt: new Date(now - 25 * 3_600_000).toISOString(),
      pausedAt: null,
      totalPausedSeconds: 180,
      netDurationSeconds: 3420,
      pauseLog: [],
      notes: '24 questões Cebraspe; revisar teorema de Bayes.',
      isManual: false,
    },
  ];
}

export function loadLocalActiveSession(): StudySessionItem | null {
  if (typeof window === 'undefined' || typeof window.localStorage?.getItem !== 'function') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(DEMO_ACTIVE_SESSION_KEY);
    return raw ? (JSON.parse(raw) as StudySessionItem) : null;
  } catch {
    return null;
  }
}

function saveLocalActiveSession(session: StudySessionItem | null) {
  if (typeof window === 'undefined' || typeof window.localStorage?.setItem !== 'function') return;
  if (session) {
    window.localStorage.setItem(DEMO_ACTIVE_SESSION_KEY, JSON.stringify(session));
  } else {
    window.localStorage.removeItem(DEMO_ACTIVE_SESSION_KEY);
  }
}

export function loadLocalSessionHistory(): StudySessionItem[] {
  if (typeof window === 'undefined' || typeof window.localStorage?.getItem !== 'function') {
    return createInitialDemoHistory();
  }
  try {
    const raw = window.localStorage.getItem(DEMO_SESSIONS_HISTORY_KEY);
    if (!raw) {
      const initial = createInitialDemoHistory();
      window.localStorage.setItem(DEMO_SESSIONS_HISTORY_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as StudySessionItem[];
  } catch {
    return createInitialDemoHistory();
  }
}

function saveLocalSessionHistory(items: StudySessionItem[]) {
  if (typeof window === 'undefined' || typeof window.localStorage?.setItem !== 'function') return;
  window.localStorage.setItem(DEMO_SESSIONS_HISTORY_KEY, JSON.stringify(items));
}

export async function fetchActiveStudySession(
  isAuthenticated: boolean,
): Promise<StudySessionItem | null> {
  if (isAuthenticated) {
    return apiRequest<StudySessionItem | null>('/api/v1/study-sessions/active');
  }
  return loadLocalActiveSession();
}

export async function listStudySessions(
  isAuthenticated: boolean,
  filters: { subjectId?: string; studyType?: StudyType } = {},
): Promise<StudySessionItem[]> {
  if (isAuthenticated) {
    const params = new URLSearchParams();
    if (filters.subjectId) params.set('subjectId', filters.subjectId);
    if (filters.studyType) params.set('studyType', filters.studyType);
    const qs = params.toString();
    return apiRequest<StudySessionItem[]>(`/api/v1/study-sessions${qs ? `?${qs}` : ''}`);
  }

  return loadLocalSessionHistory().filter(
    (s) =>
      (!filters.subjectId || s.subjectId === filters.subjectId) &&
      (!filters.studyType || s.studyType === filters.studyType),
  );
}

export async function startStudySession(
  isAuthenticated: boolean,
  input: StartSessionInput,
): Promise<StudySessionItem> {
  if (isAuthenticated) {
    return apiRequest<StudySessionItem>('/api/v1/study-sessions/start', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  const subjects = loadLocalSubjects();
  const subj = subjects.find((s) => s.id === input.subjectId) ?? subjects[0];
  const topic = input.topicId
    ? subj?.topics.find((t) => t.id === input.topicId) ?? null
    : null;

  const session: StudySessionItem = {
    id: `sess-${Date.now()}`,
    subjectId: subj?.id ?? input.subjectId,
    subjectName: subj?.name ?? 'Estudo Livre',
    subjectColor: subj?.color ?? '#B8A6FF',
    topicId: topic?.id ?? null,
    topicTitle: topic?.title ?? null,
    studyType: input.studyType,
    mode: input.mode === 'MANUAL' ? 'STOPWATCH' : input.mode,
    status: 'RUNNING',
    startedAt: new Date().toISOString(),
    endedAt: null,
    pausedAt: null,
    totalPausedSeconds: 0,
    netDurationSeconds: 0,
    pauseLog: [],
    notes: input.notes || null,
    isManual: false,
  };
  saveLocalActiveSession(session);
  return session;
}

export async function pauseStudySession(
  isAuthenticated: boolean,
  sessionId: string,
): Promise<StudySessionItem> {
  if (isAuthenticated) {
    return apiRequest<StudySessionItem>(`/api/v1/study-sessions/${sessionId}/pause`, {
      method: 'POST',
      body: '{}',
    });
  }

  const current = loadLocalActiveSession();
  if (!current || current.id !== sessionId) throw new Error('Sessão ativa não encontrada');
  const updated: StudySessionItem = {
    ...current,
    status: 'PAUSED',
    pausedAt: new Date().toISOString(),
  };
  saveLocalActiveSession(updated);
  return updated;
}

export async function resumeStudySession(
  isAuthenticated: boolean,
  sessionId: string,
): Promise<StudySessionItem> {
  if (isAuthenticated) {
    return apiRequest<StudySessionItem>(`/api/v1/study-sessions/${sessionId}/resume`, {
      method: 'POST',
      body: '{}',
    });
  }

  const current = loadLocalActiveSession();
  if (!current || current.id !== sessionId || !current.pausedAt) {
    throw new Error('Sessão pausada não encontrada');
  }
  const nowMs = Date.now();
  const pausedAtMs = new Date(current.pausedAt).getTime();
  const updated: StudySessionItem = {
    ...current,
    status: 'RUNNING',
    pausedAt: null,
    totalPausedSeconds: current.totalPausedSeconds + Math.floor(Math.max(0, nowMs - pausedAtMs) / 1000),
    pauseLog: [...current.pauseLog, { pausedAtMs, resumedAtMs: nowMs }],
  };
  saveLocalActiveSession(updated);
  return updated;
}

export async function finishStudySession(
  isAuthenticated: boolean,
  sessionId: string,
  notes?: string,
): Promise<StudySessionItem> {
  if (isAuthenticated) {
    return apiRequest<StudySessionItem>(`/api/v1/study-sessions/${sessionId}/finish`, {
      method: 'POST',
      body: JSON.stringify({ notes }),
    });
  }

  const current = loadLocalActiveSession();
  if (!current || current.id !== sessionId) throw new Error('Sessão ativa não encontrada');

  const nowMs = Date.now();
  const activePauseMs = current.pausedAt ? new Date(current.pausedAt).getTime() : null;
  const netSeconds = computeNetStudySeconds(
    new Date(current.startedAt).getTime(),
    nowMs,
    current.pauseLog,
    activePauseMs,
  );

  const completed: StudySessionItem = {
    ...current,
    status: 'COMPLETED',
    endedAt: new Date(nowMs).toISOString(),
    pausedAt: null,
    netDurationSeconds: Math.max(1, netSeconds),
    notes: notes !== undefined ? (notes.trim() || null) : current.notes,
  };
  saveLocalActiveSession(null);
  saveLocalSessionHistory([completed, ...loadLocalSessionHistory()]);
  return completed;
}

export async function createManualStudySession(
  isAuthenticated: boolean,
  input: ManualSessionInput,
): Promise<StudySessionItem> {
  if (isAuthenticated) {
    return apiRequest<StudySessionItem>('/api/v1/study-sessions/manual', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  const subjects = loadLocalSubjects();
  const subj = subjects.find((s) => s.id === input.subjectId) ?? subjects[0];
  const topic = input.topicId
    ? subj?.topics.find((t) => t.id === input.topicId) ?? null
    : null;

  const grossSec = Math.floor(
    (new Date(input.endedAtIso).getTime() - new Date(input.startedAtIso).getTime()) / 1000,
  );
  const pausedSec = input.pausedMinutes * 60;
  const netSec = Math.max(60, grossSec - pausedSec);

  const created: StudySessionItem = {
    id: `sess-man-${Date.now()}`,
    subjectId: subj?.id ?? input.subjectId,
    subjectName: subj?.name ?? 'Estudo Livre',
    subjectColor: subj?.color ?? '#B8A6FF',
    topicId: topic?.id ?? null,
    topicTitle: topic?.title ?? null,
    studyType: input.studyType,
    mode: 'MANUAL',
    status: 'COMPLETED',
    startedAt: input.startedAtIso,
    endedAt: input.endedAtIso,
    pausedAt: null,
    totalPausedSeconds: pausedSec,
    netDurationSeconds: netSec,
    pauseLog: [],
    notes: input.notes || null,
    isManual: true,
  };
  saveLocalSessionHistory([created, ...loadLocalSessionHistory()]);
  return created;
}

export async function deleteStudySession(
  isAuthenticated: boolean,
  sessionId: string,
): Promise<void> {
  if (isAuthenticated) {
    await apiRequest<{ ok: boolean }>(`/api/v1/study-sessions/${sessionId}`, {
      method: 'DELETE',
    });
    return;
  }

  saveLocalSessionHistory(loadLocalSessionHistory().filter((s) => s.id !== sessionId));
}
