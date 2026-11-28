import type {
  CreateMistakeNoteInput,
  MistakeNoteItem,
  UpdateMistakeNoteInput,
} from '@sinapse/shared';
import { apiRequest } from './api-client';
import { loadLocalSubjects } from './subjects.service';

const DEMO_MISTAKES_KEY = 'sinapse:demo-mistakes:v1';

function createInitialDemoMistakes(): MistakeNoteItem[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'mst-1',
      subjectId: 'subj-const',
      subjectName: 'Direito Constitucional',
      subjectColor: '#B8A6FF',
      topicId: 'top-const-3',
      topicTitle: 'Controle de Constitucionalidade (ADI, ADC, ADPF)',
      questionLogId: 'qlog-1',
      title: 'Legitimidade de Governador x Mesa da Assembleia na ADI',
      errorReason: 'Deixei de verificar exigência de pertinência temática para legitimados especiais.',
      correction:
        'Art. 103 CF: Governador, Mesa de Assembleia, Confederação Sindical e entidade de classe exigem pertinência temática.',
      isResolved: false,
      resolvedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'mst-2',
      subjectId: 'subj-adm',
      subjectName: 'Direito Administrativo',
      subjectColor: '#7DD3FC',
      topicId: 'top-adm-1',
      topicTitle: 'Atos Administrativos',
      questionLogId: 'qlog-2',
      title: 'Convalidação de competência exclusiva vs não exclusiva',
      errorReason: 'Troquei vício sanável de competência em relação à matéria.',
      correction:
        'Vício de competência é sanável por ratificação, salvo competência exclusiva ou em razão da matéria.',
      isResolved: true,
      resolvedAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function loadLocalMistakeNotes(): MistakeNoteItem[] {
  try {
    const raw = window.localStorage.getItem(DEMO_MISTAKES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MistakeNoteItem[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback
  }
  const initial = createInitialDemoMistakes();
  saveLocalMistakeNotes(initial);
  return initial;
}

function saveLocalMistakeNotes(items: MistakeNoteItem[]): void {
  try {
    window.localStorage.setItem(DEMO_MISTAKES_KEY, JSON.stringify(items));
  } catch {
    // Ignore
  }
}

export async function listMistakeNotes(isAuthenticated: boolean): Promise<MistakeNoteItem[]> {
  if (isAuthenticated) {
    return apiRequest<MistakeNoteItem[]>('/api/v1/mistakes');
  }
  return loadLocalMistakeNotes().sort(
    (a, b) => Number(a.isResolved) - Number(b.isResolved),
  );
}

export async function createMistakeNote(
  isAuthenticated: boolean,
  input: CreateMistakeNoteInput,
): Promise<MistakeNoteItem> {
  if (isAuthenticated) {
    return apiRequest<MistakeNoteItem>('/api/v1/mistakes', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  const subjects = loadLocalSubjects();
  const subj = subjects.find((s) => s.id === input.subjectId);
  const topic = input.topicId ? subj?.topics.find((t) => t.id === input.topicId) : undefined;
  const nowIso = new Date().toISOString();

  const created: MistakeNoteItem = {
    id: `mst-${crypto.randomUUID()}`,
    subjectId: input.subjectId,
    subjectName: subj?.name ?? 'Disciplina',
    subjectColor: subj?.color ?? '#B8A6FF',
    topicId: input.topicId ?? null,
    topicTitle: topic?.title ?? null,
    questionLogId: input.questionLogId ?? null,
    title: input.title.trim(),
    errorReason: input.errorReason.trim(),
    correction: input.correction.trim(),
    isResolved: false,
    resolvedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  saveLocalMistakeNotes([created, ...loadLocalMistakeNotes()]);
  return created;
}

export async function updateMistakeNote(
  isAuthenticated: boolean,
  noteId: string,
  input: UpdateMistakeNoteInput,
): Promise<MistakeNoteItem> {
  if (isAuthenticated) {
    return apiRequest<MistakeNoteItem>(`/api/v1/mistakes/${noteId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  }

  const nowIso = new Date().toISOString();
  const next = loadLocalMistakeNotes().map((m) => {
    if (m.id !== noteId) return m;
    const isResolved = input.isResolved ?? m.isResolved;
    return {
      ...m,
      title: input.title !== undefined ? input.title.trim() : m.title,
      errorReason: input.errorReason !== undefined ? input.errorReason.trim() : m.errorReason,
      correction: input.correction !== undefined ? input.correction.trim() : m.correction,
      isResolved,
      resolvedAt: isResolved ? m.resolvedAt ?? nowIso : null,
      updatedAt: nowIso,
    };
  });
  saveLocalMistakeNotes(next);
  return next.find((m) => m.id === noteId)!;
}

export async function deleteMistakeNote(
  isAuthenticated: boolean,
  noteId: string,
): Promise<void> {
  if (isAuthenticated) {
    await apiRequest(`/api/v1/mistakes/${noteId}`, { method: 'DELETE' });
    return;
  }
  saveLocalMistakeNotes(loadLocalMistakeNotes().filter((m) => m.id !== noteId));
}
