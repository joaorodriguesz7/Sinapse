import {
  distributeCycleMinutes,
  type CreateStudyCycleInput,
  type StudyCycle,
  type UpdateStudyCycleInput,
} from '@sinapse/shared';
import { apiRequest } from './api-client';
import { loadLocalSubjects } from './subjects.service';

const DEMO_CYCLES_KEY = 'sinapse:demo-cycles:v1';

function createInitialDemoCycle(): StudyCycle[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'cyc-demo-1',
      name: 'Ciclo Principal — Edital Base',
      isActive: true,
      weeklyHoursTarget: 20,
      currentItemIndex: 1,
      totalCycleMinutes: 600,
      createdAt: nowIso,
      updatedAt: nowIso,
      items: [
        {
          id: 'cyci-1',
          subjectId: 'subj-const',
          subjectName: 'Direito Constitucional',
          subjectColor: '#B8A6FF',
          orderIndex: 0,
          plannedMinutes: 180,
          completedCycles: 4,
          weight: 2,
          priority: 5,
        },
        {
          id: 'cyci-2',
          subjectId: 'subj-adm',
          subjectName: 'Direito Administrativo',
          subjectColor: '#7DD3FC',
          orderIndex: 1,
          plannedMinutes: 150,
          completedCycles: 3,
          weight: 1.5,
          priority: 4,
        },
        {
          id: 'cyci-3',
          subjectId: 'subj-port',
          subjectName: 'Português',
          subjectColor: '#86EFAC',
          orderIndex: 2,
          plannedMinutes: 150,
          completedCycles: 3,
          weight: 1.5,
          priority: 4,
        },
        {
          id: 'cyci-4',
          subjectId: 'subj-rlm',
          subjectName: 'Raciocínio Lógico',
          subjectColor: '#FDE68A',
          orderIndex: 3,
          plannedMinutes: 120,
          completedCycles: 3,
          weight: 1,
          priority: 3,
        },
      ],
    },
  ];
}

function loadLocalCycles(): StudyCycle[] {
  try {
    const raw = window.localStorage.getItem(DEMO_CYCLES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StudyCycle[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback
  }
  const initial = createInitialDemoCycle();
  saveLocalCycles(initial);
  return initial;
}

function saveLocalCycles(cycles: StudyCycle[]): void {
  try {
    window.localStorage.setItem(DEMO_CYCLES_KEY, JSON.stringify(cycles));
  } catch {
    // Ignore
  }
}

export async function listStudyCycles(isAuthenticated: boolean): Promise<StudyCycle[]> {
  if (isAuthenticated) {
    return apiRequest<StudyCycle[]>('/api/v1/cycles');
  }
  return loadLocalCycles();
}

export async function createStudyCycle(
  isAuthenticated: boolean,
  input: CreateStudyCycleInput,
): Promise<StudyCycle> {
  if (isAuthenticated) {
    return apiRequest<StudyCycle>('/api/v1/cycles', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  const subjects = loadLocalSubjects();
  const minutes = input.autoDistribute
    ? distributeCycleMinutes(input.items, input.weeklyHoursTarget)
    : input.items.map((i) => i.plannedMinutes ?? 60);

  const items = input.items.map((item, idx) => {
    const subj = subjects.find((s) => s.id === item.subjectId);
    return {
      id: `cyci-${crypto.randomUUID()}`,
      subjectId: item.subjectId,
      subjectName: subj?.name ?? 'Disciplina',
      subjectColor: subj?.color ?? '#B8A6FF',
      orderIndex: idx,
      plannedMinutes: minutes[idx] ?? 60,
      completedCycles: 0,
      weight: item.weight,
      priority: item.priority,
    };
  });

  const nowIso = new Date().toISOString();
  const created: StudyCycle = {
    id: `cyc-${crypto.randomUUID()}`,
    name: input.name.trim(),
    isActive: true,
    weeklyHoursTarget: input.weeklyHoursTarget,
    currentItemIndex: 0,
    totalCycleMinutes: items.reduce((acc, i) => acc + i.plannedMinutes, 0),
    items,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const next = [created, ...loadLocalCycles().map((c) => ({ ...c, isActive: false }))];
  saveLocalCycles(next);
  return created;
}

export async function updateStudyCycle(
  isAuthenticated: boolean,
  cycleId: string,
  input: UpdateStudyCycleInput,
): Promise<StudyCycle> {
  if (isAuthenticated) {
    return apiRequest<StudyCycle>(`/api/v1/cycles/${cycleId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  }

  const subjects = loadLocalSubjects();
  const list = loadLocalCycles();
  const next = list.map((c) => {
    if (c.id !== cycleId) {
      return input.isActive ? { ...c, isActive: false } : c;
    }
    const weeklyHours = input.weeklyHoursTarget ?? c.weeklyHoursTarget;
    let nextItems = c.items;
    if (input.items) {
      const mins =
        input.autoDistribute !== false
          ? distributeCycleMinutes(input.items, weeklyHours)
          : input.items.map((i) => i.plannedMinutes ?? 60);
      nextItems = input.items.map((item, idx) => {
        const subj = subjects.find((s) => s.id === item.subjectId);
        return {
          id: `cyci-${crypto.randomUUID()}`,
          subjectId: item.subjectId,
          subjectName: subj?.name ?? 'Disciplina',
          subjectColor: subj?.color ?? '#B8A6FF',
          orderIndex: idx,
          plannedMinutes: mins[idx] ?? 60,
          completedCycles: 0,
          weight: item.weight,
          priority: item.priority,
        };
      });
    }
    return {
      ...c,
      name: input.name !== undefined ? input.name.trim() : c.name,
      isActive: input.isActive ?? c.isActive,
      weeklyHoursTarget: weeklyHours,
      currentItemIndex: input.currentItemIndex ?? c.currentItemIndex,
      items: nextItems,
      totalCycleMinutes: nextItems.reduce((acc, i) => acc + i.plannedMinutes, 0),
      updatedAt: new Date().toISOString(),
    };
  });
  saveLocalCycles(next);
  return next.find((c) => c.id === cycleId)!;
}

export async function advanceStudyCycle(
  isAuthenticated: boolean,
  cycleId: string,
  targetIndex?: number,
): Promise<StudyCycle> {
  if (isAuthenticated) {
    return apiRequest<StudyCycle>(`/api/v1/cycles/${cycleId}/advance`, {
      method: 'POST',
      body: JSON.stringify(targetIndex !== undefined ? { targetIndex } : {}),
    });
  }

  const list = loadLocalCycles();
  const next = list.map((c) => {
    if (c.id !== cycleId || c.items.length === 0) return c;
    const nextIndex =
      targetIndex !== undefined
        ? Math.max(0, Math.min(c.items.length - 1, targetIndex))
        : (c.currentItemIndex + 1) % c.items.length;
    const items = c.items.map((item, idx) =>
      targetIndex === undefined && idx === c.currentItemIndex % c.items.length
        ? { ...item, completedCycles: item.completedCycles + 1 }
        : item,
    );
    return {
      ...c,
      currentItemIndex: nextIndex,
      items,
      updatedAt: new Date().toISOString(),
    };
  });
  saveLocalCycles(next);
  return next.find((c) => c.id === cycleId)!;
}

export async function deleteStudyCycle(
  isAuthenticated: boolean,
  cycleId: string,
): Promise<void> {
  if (isAuthenticated) {
    await apiRequest(`/api/v1/cycles/${cycleId}`, { method: 'DELETE' });
    return;
  }
  saveLocalCycles(loadLocalCycles().filter((c) => c.id !== cycleId));
}
