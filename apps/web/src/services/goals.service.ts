import type {
  CreateGoalInput,
  GoalItem,
  UpdateGoalInput,
} from '@sinapse/shared';
import { apiRequest } from './api-client';
import { loadLocalSessionHistory } from './study-sessions.service';
import { loadLocalSubjects } from './subjects.service';

const DEMO_GOALS_KEY = 'sinapse:demo-goals:v2';

function createInitialDemoGoals(): GoalItem[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'goal-daily',
      subjectId: null,
      subjectName: null,
      subjectColor: null,
      title: 'Meta diária de horas líquidas',
      periodType: 'DAILY',
      metricType: 'NET_HOURS',
      targetValue: 3.5,
      currentValue: 2.7,
      progressPercent: 77,
      startsAt: nowIso,
      endsAt: null,
      isCompleted: false,
      createdAt: nowIso,
    },
    {
      id: 'goal-weekly',
      subjectId: null,
      subjectName: null,
      subjectColor: null,
      title: 'Meta semanal de constância',
      periodType: 'WEEKLY',
      metricType: 'NET_HOURS',
      targetValue: 22,
      currentValue: 18.4,
      progressPercent: 84,
      startsAt: nowIso,
      endsAt: null,
      isCompleted: false,
      createdAt: nowIso,
    },
    {
      id: 'goal-const-topics',
      subjectId: 'subj-const',
      subjectName: 'Direito Constitucional',
      subjectColor: '#B8A6FF',
      title: 'Fechar 80% do edital de Constitucional',
      periodType: 'MONTHLY',
      metricType: 'TOPIC_COMPLETION',
      targetValue: 80,
      currentValue: 67,
      progressPercent: 84,
      startsAt: nowIso,
      endsAt: null,
      isCompleted: false,
      createdAt: nowIso,
    },
    {
      id: 'goal-completed-prev',
      subjectId: null,
      subjectName: null,
      subjectColor: null,
      title: 'Bateria de 200 questões na semana anterior',
      periodType: 'WEEKLY',
      metricType: 'QUESTIONS_COUNT',
      targetValue: 200,
      currentValue: 218,
      progressPercent: 100,
      startsAt: new Date(Date.now() - 10 * 86_400_000).toISOString(),
      endsAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
      isCompleted: true,
      createdAt: new Date(Date.now() - 10 * 86_400_000).toISOString(),
    },
  ];
}

function loadLocalGoals(): GoalItem[] {
  if (typeof window === 'undefined' || typeof window.localStorage?.getItem !== 'function') {
    return createInitialDemoGoals();
  }
  try {
    const raw = window.localStorage.getItem(DEMO_GOALS_KEY);
    if (!raw) {
      const initial = createInitialDemoGoals();
      window.localStorage.setItem(DEMO_GOALS_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as GoalItem[];
  } catch {
    return createInitialDemoGoals();
  }
}

function saveLocalGoals(items: GoalItem[]) {
  if (typeof window === 'undefined' || typeof window.localStorage?.setItem !== 'function') return;
  window.localStorage.setItem(DEMO_GOALS_KEY, JSON.stringify(items));
}

function hydrateDemoGoalProgress(goal: GoalItem): GoalItem {
  if (goal.metricType === 'TOPIC_COMPLETION') {
    const subjects = loadLocalSubjects();
    const relevant = goal.subjectId
      ? subjects.filter((s) => s.id === goal.subjectId)
      : subjects;
    const totalTopics = relevant.reduce((acc, s) => acc + s.topicsCount, 0);
    const doneTopics = relevant.reduce((acc, s) => acc + s.completedTopicsCount, 0);
    const pct = totalTopics > 0 ? Math.round((doneTopics / totalTopics) * 100) : goal.currentValue;
    const currentValue = Math.max(goal.currentValue, pct);
    const progressPercent = Math.min(100, Math.round((currentValue / Math.max(1, goal.targetValue)) * 100));
    return {
      ...goal,
      currentValue,
      progressPercent,
      isCompleted: goal.isCompleted || currentValue >= goal.targetValue,
    };
  }

  if (goal.metricType === 'NET_HOURS' && !goal.isCompleted) {
    const sessions = loadLocalSessionHistory();
    const extraSec = sessions
      .filter((s) => !s.id.startsWith('demo-sess-') && (!goal.subjectId || s.subjectId === goal.subjectId))
      .reduce((acc, s) => acc + s.netDurationSeconds, 0);
    const currentValue = Number((goal.currentValue + extraSec / 3600).toFixed(2));
    const progressPercent = Math.min(100, Math.round((currentValue / Math.max(0.5, goal.targetValue)) * 100));
    return {
      ...goal,
      currentValue,
      progressPercent,
      isCompleted: currentValue >= goal.targetValue,
    };
  }

  return goal;
}

export async function listGoals(isAuthenticated: boolean): Promise<GoalItem[]> {
  if (isAuthenticated) {
    return apiRequest<GoalItem[]>('/api/v1/goals');
  }
  return loadLocalGoals().map(hydrateDemoGoalProgress);
}

export async function createGoal(
  isAuthenticated: boolean,
  input: CreateGoalInput,
): Promise<GoalItem> {
  if (isAuthenticated) {
    return apiRequest<GoalItem>('/api/v1/goals', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  const subjects = loadLocalSubjects();
  const subj = input.subjectId ? subjects.find((s) => s.id === input.subjectId) : undefined;
  const nowIso = new Date().toISOString();
  const created: GoalItem = {
    id: `goal-${Date.now()}`,
    subjectId: subj?.id ?? null,
    subjectName: subj?.name ?? null,
    subjectColor: subj?.color ?? null,
    title: input.title.trim(),
    periodType: input.periodType,
    metricType: input.metricType,
    targetValue: input.targetValue,
    currentValue: 0,
    progressPercent: 0,
    startsAt: input.startsAtIso ?? nowIso,
    endsAt: input.endsAtIso ?? null,
    isCompleted: false,
    createdAt: nowIso,
  };
  saveLocalGoals([created, ...loadLocalGoals()]);
  return hydrateDemoGoalProgress(created);
}

export async function updateGoal(
  isAuthenticated: boolean,
  goalId: string,
  input: UpdateGoalInput,
): Promise<GoalItem> {
  if (isAuthenticated) {
    return apiRequest<GoalItem>(`/api/v1/goals/${goalId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  }

  let updated: GoalItem | null = null;
  const next = loadLocalGoals().map((g) => {
    if (g.id !== goalId) return g;
    const targetValue = input.targetValue ?? g.targetValue;
    const currentValue = input.currentValue ?? g.currentValue;
    updated = {
      ...g,
      title: input.title ?? g.title,
      targetValue,
      currentValue,
      isCompleted: input.isCompleted ?? g.isCompleted,
      progressPercent: Math.min(100, Math.round((currentValue / Math.max(0.1, targetValue)) * 100)),
    };
    return updated;
  });
  saveLocalGoals(next);
  if (!updated) throw new Error('Meta não encontrada');
  return updated;
}

export async function deleteGoal(isAuthenticated: boolean, goalId: string): Promise<void> {
  if (isAuthenticated) {
    await apiRequest<{ ok: boolean }>(`/api/v1/goals/${goalId}`, {
      method: 'DELETE',
    });
    return;
  }
  saveLocalGoals(loadLocalGoals().filter((g) => g.id !== goalId));
}
