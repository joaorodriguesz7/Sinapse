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
import { apiRequest } from './api-client';

const DEMO_SUBJECTS_KEY = 'sinapse:demo-subjects:v2';

function createInitialDemoSubjects(): SubjectSummary[] {
  return [
    {
      id: 'subj-const',
      name: 'Direito Constitucional',
      color: '#B8A6FF',
      icon: 'scale',
      priority: 5,
      weight: 2,
      isArchived: false,
      netHours: 14.5,
      questionsSolved: 210,
      accuracyPercent: 86,
      completionPercent: 67,
      topicsCount: 3,
      completedTopicsCount: 2,
      topics: [
        {
          id: 'top-const-1',
          subjectId: 'subj-const',
          parentTopicId: null,
          title: 'Direitos e Garantias Fundamentais',
          orderIndex: 0,
          isCompleted: true,
          completedAt: new Date(Date.now() - 5 * 86_400_000).toISOString(),
        },
        {
          id: 'top-const-2',
          subjectId: 'subj-const',
          parentTopicId: 'top-const-1',
          title: 'Remédios Constitucionais (MS, HC, MI, HD)',
          orderIndex: 1,
          isCompleted: true,
          completedAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
        },
        {
          id: 'top-const-3',
          subjectId: 'subj-const',
          parentTopicId: null,
          title: 'Controle de Constitucionalidade (ADI, ADC, ADPF)',
          orderIndex: 2,
          isCompleted: false,
          completedAt: null,
        },
      ],
    },
    {
      id: 'subj-adm',
      name: 'Direito Administrativo',
      color: '#7DD3FC',
      icon: 'scale',
      priority: 4,
      weight: 1.5,
      isArchived: false,
      netHours: 11.2,
      questionsSolved: 175,
      accuracyPercent: 79,
      completionPercent: 50,
      topicsCount: 2,
      completedTopicsCount: 1,
      topics: [
        {
          id: 'top-adm-1',
          subjectId: 'subj-adm',
          parentTopicId: null,
          title: 'Atos Administrativos',
          orderIndex: 0,
          isCompleted: true,
          completedAt: new Date(Date.now() - 4 * 86_400_000).toISOString(),
        },
        {
          id: 'top-adm-2',
          subjectId: 'subj-adm',
          parentTopicId: null,
          title: 'Lei 14.133/21 — Licitações e Contratos',
          orderIndex: 1,
          isCompleted: false,
          completedAt: null,
        },
      ],
    },
    {
      id: 'subj-port',
      name: 'Língua Portuguesa',
      color: '#86EFAC',
      icon: 'book',
      priority: 4,
      weight: 1.5,
      isArchived: false,
      netHours: 9.8,
      questionsSolved: 194,
      accuracyPercent: 83,
      completionPercent: 50,
      topicsCount: 2,
      completedTopicsCount: 1,
      topics: [
        {
          id: 'top-port-1',
          subjectId: 'subj-port',
          parentTopicId: null,
          title: 'Morfologia e Classes Gramaticais',
          orderIndex: 0,
          isCompleted: true,
          completedAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
        },
        {
          id: 'top-port-2',
          subjectId: 'subj-port',
          parentTopicId: null,
          title: 'Sintaxe de Período Composto',
          orderIndex: 1,
          isCompleted: false,
          completedAt: null,
        },
      ],
    },
    {
      id: 'subj-rlm',
      name: 'Raciocínio Lógico',
      color: '#FCD34D',
      icon: 'brain',
      priority: 3,
      weight: 1,
      isArchived: false,
      netHours: 6.4,
      questionsSolved: 112,
      accuracyPercent: 63,
      completionPercent: 0,
      topicsCount: 1,
      completedTopicsCount: 0,
      topics: [
        {
          id: 'top-rlm-1',
          subjectId: 'subj-rlm',
          parentTopicId: null,
          title: 'Probabilidade Condicional e Análise Combinatória',
          orderIndex: 0,
          isCompleted: false,
          completedAt: null,
        },
      ],
    },
  ];
}

function recalculateSubjectStats(subj: SubjectSummary): SubjectSummary {
  const completedTopicsCount = subj.topics.filter((t) => t.isCompleted).length;
  const topicsCount = subj.topics.length;
  const completionPercent =
    topicsCount > 0 ? Math.round((completedTopicsCount / topicsCount) * 100) : 0;
  return {
    ...subj,
    topicsCount,
    completedTopicsCount,
    completionPercent,
  };
}

export function loadLocalSubjects(): SubjectSummary[] {
  if (typeof window === 'undefined' || typeof window.localStorage?.getItem !== 'function') {
    return createInitialDemoSubjects();
  }
  try {
    const raw = window.localStorage.getItem(DEMO_SUBJECTS_KEY);
    if (!raw) {
      const initial = createInitialDemoSubjects();
      window.localStorage.setItem(DEMO_SUBJECTS_KEY, JSON.stringify(initial));
      return initial;
    }
    return (JSON.parse(raw) as SubjectSummary[]).map(recalculateSubjectStats);
  } catch {
    return createInitialDemoSubjects();
  }
}

function saveLocalSubjects(items: SubjectSummary[]) {
  if (typeof window === 'undefined' || typeof window.localStorage?.setItem !== 'function') return;
  window.localStorage.setItem(DEMO_SUBJECTS_KEY, JSON.stringify(items.map(recalculateSubjectStats)));
}

export async function listSubjects(isAuthenticated: boolean): Promise<SubjectSummary[]> {
  if (isAuthenticated) {
    return apiRequest<SubjectSummary[]>('/api/v1/subjects');
  }
  return loadLocalSubjects();
}

export async function createSubject(
  isAuthenticated: boolean,
  input: CreateSubjectInput,
): Promise<SubjectSummary> {
  if (isAuthenticated) {
    return apiRequest<SubjectSummary>('/api/v1/subjects', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  const current = loadLocalSubjects();
  const created: SubjectSummary = {
    id: `subj-${Date.now()}`,
    name: input.name.trim(),
    color: input.color,
    icon: input.icon,
    priority: input.priority,
    weight: input.weight,
    isArchived: false,
    netHours: 0,
    questionsSolved: 0,
    accuracyPercent: 0,
    completionPercent: 0,
    topicsCount: 0,
    completedTopicsCount: 0,
    topics: [],
  };
  saveLocalSubjects([created, ...current]);
  return created;
}

export async function updateSubject(
  isAuthenticated: boolean,
  subjectId: string,
  input: UpdateSubjectInput,
): Promise<SubjectSummary> {
  if (isAuthenticated) {
    return apiRequest<SubjectSummary>(`/api/v1/subjects/${subjectId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  }

  const current = loadLocalSubjects();
  let updatedItem: SubjectSummary | null = null;
  const next = current.map((s) => {
    if (s.id !== subjectId) return s;
    updatedItem = recalculateSubjectStats({
      ...s,
      name: input.name ?? s.name,
      color: input.color ?? s.color,
      icon: input.icon ?? s.icon,
      priority: input.priority ?? s.priority,
      weight: input.weight ?? s.weight,
      isArchived: input.isArchived ?? s.isArchived,
    });
    return updatedItem;
  });
  saveLocalSubjects(next);
  if (!updatedItem) throw new Error('Disciplina não encontrada');
  return updatedItem;
}

export async function deleteSubject(isAuthenticated: boolean, subjectId: string): Promise<void> {
  if (isAuthenticated) {
    await apiRequest<{ ok: boolean }>(`/api/v1/subjects/${subjectId}`, {
      method: 'DELETE',
    });
    return;
  }

  const current = loadLocalSubjects();
  saveLocalSubjects(current.filter((s) => s.id !== subjectId));
}

export async function createTopic(
  isAuthenticated: boolean,
  subjectId: string,
  input: CreateTopicInput,
): Promise<TopicItem> {
  if (isAuthenticated) {
    return apiRequest<TopicItem>(`/api/v1/subjects/${subjectId}/topics`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  const current = loadLocalSubjects();
  let createdTopic: TopicItem | null = null;
  const next = current.map((subj) => {
    if (subj.id !== subjectId) return subj;
    createdTopic = {
      id: `top-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      subjectId,
      parentTopicId: input.parentTopicId ?? null,
      title: input.title.trim(),
      orderIndex: subj.topics.length,
      isCompleted: false,
      completedAt: null,
    };
    return recalculateSubjectStats({
      ...subj,
      topics: [...subj.topics, createdTopic],
    });
  });
  saveLocalSubjects(next);
  if (!createdTopic) throw new Error('Disciplina não encontrada');
  return createdTopic;
}

export async function updateTopic(
  isAuthenticated: boolean,
  topicId: string,
  input: UpdateTopicInput,
): Promise<TopicItem> {
  if (isAuthenticated) {
    return apiRequest<TopicItem>(`/api/v1/topics/${topicId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  }

  const current = loadLocalSubjects();
  let updatedTopic: TopicItem | null = null;
  const next = current.map((subj) => {
    if (!subj.topics.some((t) => t.id === topicId)) return subj;
    const topics = subj.topics.map((t) => {
      if (t.id !== topicId) return t;
      const nextCompleted = input.isCompleted ?? t.isCompleted;
      updatedTopic = {
        ...t,
        title: input.title ?? t.title,
        isCompleted: nextCompleted,
        completedAt:
          input.isCompleted === undefined
            ? t.completedAt
            : nextCompleted
              ? new Date().toISOString()
              : null,
      };
      return updatedTopic;
    });
    return recalculateSubjectStats({ ...subj, topics });
  });
  saveLocalSubjects(next);
  if (!updatedTopic) throw new Error('Assunto não encontrado');
  return updatedTopic;
}

export async function deleteTopic(isAuthenticated: boolean, topicId: string): Promise<void> {
  if (isAuthenticated) {
    await apiRequest<{ ok: boolean }>(`/api/v1/topics/${topicId}`, {
      method: 'DELETE',
    });
    return;
  }

  const current = loadLocalSubjects();
  const next = current.map((subj) => {
    if (!subj.topics.some((t) => t.id === topicId)) return subj;
    return recalculateSubjectStats({
      ...subj,
      topics: subj.topics
        .filter((t) => t.id !== topicId)
        .map((t) => (t.parentTopicId === topicId ? { ...t, parentTopicId: null } : t)),
    });
  });
  saveLocalSubjects(next);
}

export async function importSubjectsCsv(
  isAuthenticated: boolean,
  csvText: string,
): Promise<CsvImportResult> {
  if (isAuthenticated) {
    return apiRequest<CsvImportResult>('/api/v1/subjects/import-csv', {
      method: 'POST',
      body: JSON.stringify({ csvText }),
    });
  }

  const parsed = parseSubjectsCsv(csvText);
  const current = loadLocalSubjects();
  let subjectsCreated = 0;
  let subjectsReused = 0;
  let topicsCreated = 0;

  for (const group of parsed.groups) {
    let subj = current.find((s) => s.name.toLowerCase() === group.name.toLowerCase());
    if (!subj) {
      subj = {
        id: `subj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: group.name,
        color: group.color,
        icon: 'book',
        priority: group.priority,
        weight: group.weight,
        isArchived: false,
        netHours: 0,
        questionsSolved: 0,
        accuracyPercent: 0,
        completionPercent: 0,
        topicsCount: 0,
        completedTopicsCount: 0,
        topics: [],
      };
      current.push(subj);
      subjectsCreated++;
    } else {
      subjectsReused++;
    }

    for (const node of group.topics) {
      let parent = subj.topics.find(
        (t) => !t.parentTopicId && t.title.toLowerCase() === node.title.toLowerCase(),
      );
      if (!parent) {
        parent = {
          id: `top-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          subjectId: subj.id,
          parentTopicId: null,
          title: node.title,
          orderIndex: subj.topics.length,
          isCompleted: false,
          completedAt: null,
        };
        subj.topics.push(parent);
        topicsCreated++;
      }

      for (const subTitle of node.subTopics) {
        const exists = subj.topics.some(
          (t) =>
            t.parentTopicId === parent!.id &&
            t.title.toLowerCase() === subTitle.toLowerCase(),
        );
        if (!exists) {
          subj.topics.push({
            id: `top-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            subjectId: subj.id,
            parentTopicId: parent.id,
            title: subTitle,
            orderIndex: subj.topics.length,
            isCompleted: false,
            completedAt: null,
          });
          topicsCreated++;
        }
      }
    }
  }

  saveLocalSubjects(current);
  return {
    subjectsCreated,
    subjectsReused,
    topicsCreated,
    warnings: parsed.warnings,
  };
}
