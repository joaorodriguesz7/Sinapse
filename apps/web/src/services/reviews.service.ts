import {
  DEFAULT_REVIEW_INTERVALS_DAYS,
  type CompleteReviewInput,
  type CreateReviewInput,
  type ReviewItem,
  type ReviewSummary,
} from '@sinapse/shared';
import { apiRequest } from './api-client';
import { loadLocalSubjects } from './subjects.service';

const DEMO_REVIEWS_KEY = 'sinapse:demo-reviews:v1';
const DEMO_INTERVALS_KEY = 'sinapse:demo-review-intervals:v1';

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfToday(): Date {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
}

function createInitialDemoReviews(): ReviewItem[] {
  const now = Date.now();
  return [
    {
      id: 'rev-1',
      subjectId: 'subj-const',
      subjectName: 'Direito Constitucional',
      subjectColor: '#B8A6FF',
      topicId: 'top-const-2',
      topicTitle: 'Remédios Constitucionais (MS, HC, MI, HD)',
      intervalDays: 1,
      dueAt: new Date(now - 2 * 3600_000).toISOString(),
      completedAt: null,
      status: 'PENDING',
      difficulty: null,
      notes: 'Revisão 24h gerada após conclusão do tópico.',
      isOverdue: false,
    },
    {
      id: 'rev-2',
      subjectId: 'subj-adm',
      subjectName: 'Direito Administrativo',
      subjectColor: '#7DD3FC',
      topicId: 'top-adm-1',
      topicTitle: 'Atos Administrativos',
      intervalDays: 7,
      dueAt: new Date(now - 2 * 86_400_000).toISOString(),
      completedAt: null,
      status: 'PENDING',
      difficulty: null,
      notes: 'Revisar atributos: presunção de legitimidade e autoexecutoriedade.',
      isOverdue: true,
    },
    {
      id: 'rev-3',
      subjectId: 'subj-port',
      subjectName: 'Português',
      subjectColor: '#86EFAC',
      topicId: null,
      topicTitle: 'Crase e Regência Verbal',
      intervalDays: 15,
      dueAt: new Date(now + 3 * 86_400_000).toISOString(),
      completedAt: null,
      status: 'PENDING',
      difficulty: null,
      notes: null,
      isOverdue: false,
    },
    {
      id: 'rev-4',
      subjectId: 'subj-const',
      subjectName: 'Direito Constitucional',
      subjectColor: '#B8A6FF',
      topicId: 'top-const-1',
      topicTitle: 'Direitos e Garantias Fundamentais',
      intervalDays: 30,
      dueAt: new Date(now - 5 * 86_400_000).toISOString(),
      completedAt: new Date(now - 4 * 86_400_000).toISOString(),
      status: 'COMPLETED',
      difficulty: 2,
      notes: 'Domínio sólido do Art. 5º.',
      isOverdue: false,
    },
  ];
}

export function loadLocalReviews(): ReviewItem[] {
  const todayStart = startOfToday();
  try {
    const raw = window.localStorage.getItem(DEMO_REVIEWS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ReviewItem[];
      if (Array.isArray(parsed)) {
        return parsed.map((r) => ({
          ...r,
          isOverdue: r.status === 'PENDING' && new Date(r.dueAt) < todayStart,
        }));
      }
    }
  } catch {
    // Fallback
  }
  const initial = createInitialDemoReviews();
  saveLocalReviews(initial);
  return initial;
}

function saveLocalReviews(reviews: ReviewItem[]): void {
  try {
    window.localStorage.setItem(DEMO_REVIEWS_KEY, JSON.stringify(reviews));
  } catch {
    // Ignore
  }
}

function loadLocalIntervals(): number[] {
  try {
    const raw = window.localStorage.getItem(DEMO_INTERVALS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as number[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback
  }
  return [...DEFAULT_REVIEW_INTERVALS_DAYS];
}

export async function listReviews(isAuthenticated: boolean): Promise<ReviewItem[]> {
  if (isAuthenticated) {
    return apiRequest<ReviewItem[]>('/api/v1/reviews');
  }
  return loadLocalReviews().sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());
}

export async function fetchReviewSummary(isAuthenticated: boolean): Promise<ReviewSummary> {
  if (isAuthenticated) {
    return apiRequest<ReviewSummary>('/api/v1/reviews/summary');
  }
  const all = loadLocalReviews();
  const intervalsDays = loadLocalIntervals();
  const todayStart = startOfToday();
  const todayEnd = endOfToday();
  const weekEnd = new Date(todayEnd.getTime() + 7 * 86_400_000);
  const pending = all.filter((r) => r.status === 'PENDING');
  return {
    overdue: pending.filter((r) => new Date(r.dueAt) < todayStart).length,
    pendingToday: pending.filter(
      (r) => new Date(r.dueAt) >= todayStart && new Date(r.dueAt) <= todayEnd,
    ).length,
    upcoming7Days: pending.filter(
      (r) => new Date(r.dueAt) > todayEnd && new Date(r.dueAt) <= weekEnd,
    ).length,
    completedTotal: all.filter((r) => r.status === 'COMPLETED').length,
    intervalsDays,
  };
}

export async function createReview(
  isAuthenticated: boolean,
  input: CreateReviewInput,
): Promise<ReviewItem> {
  if (isAuthenticated) {
    return apiRequest<ReviewItem>('/api/v1/reviews', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  const subjects = loadLocalSubjects();
  const subj = subjects.find((s) => s.id === input.subjectId);
  const topic = input.topicId ? subj?.topics.find((t) => t.id === input.topicId) : undefined;
  const dueAt = input.dueAt ?? new Date(Date.now() + input.intervalDays * 86_400_000).toISOString();

  const created: ReviewItem = {
    id: `rev-${crypto.randomUUID()}`,
    subjectId: input.subjectId,
    subjectName: subj?.name ?? 'Disciplina',
    subjectColor: subj?.color ?? '#B8A6FF',
    topicId: input.topicId ?? null,
    topicTitle: topic?.title ?? null,
    intervalDays: input.intervalDays,
    dueAt,
    completedAt: null,
    status: 'PENDING',
    difficulty: null,
    notes: input.notes ?? null,
    isOverdue: new Date(dueAt) < startOfToday(),
  };

  saveLocalReviews([created, ...loadLocalReviews()]);
  return created;
}

export async function generateTopicReviews(
  isAuthenticated: boolean,
  subjectId: string,
  topicId: string,
): Promise<ReviewItem[]> {
  if (isAuthenticated) {
    return apiRequest<ReviewItem[]>('/api/v1/reviews/generate-topic', {
      method: 'POST',
      body: JSON.stringify({ subjectId, topicId }),
    });
  }

  const subjects = loadLocalSubjects();
  const subj = subjects.find((s) => s.id === subjectId);
  const topic = subj?.topics.find((t) => t.id === topicId);
  const intervals = loadLocalIntervals();
  const existing = loadLocalReviews();
  const existingIntervals = new Set(
    existing.filter((r) => r.topicId === topicId && r.status === 'PENDING').map((r) => r.intervalDays),
  );

  const created: ReviewItem[] = intervals
    .filter((days) => !existingIntervals.has(days))
    .map((days) => ({
      id: `rev-${crypto.randomUUID()}`,
      subjectId,
      subjectName: subj?.name ?? 'Disciplina',
      subjectColor: subj?.color ?? '#B8A6FF',
      topicId,
      topicTitle: topic?.title ?? null,
      intervalDays: days,
      dueAt: new Date(Date.now() + days * 86_400_000).toISOString(),
      completedAt: null,
      status: 'PENDING' as const,
      difficulty: null,
      notes: `Ciclo automático ${days}d — ${topic?.title ?? 'Assunto'}`,
      isOverdue: false,
    }));

  saveLocalReviews([...created, ...existing]);
  return created;
}

export async function completeReview(
  isAuthenticated: boolean,
  reviewId: string,
  input: CompleteReviewInput,
): Promise<{ completed: ReviewItem; reinforcement: ReviewItem | null }> {
  if (isAuthenticated) {
    return apiRequest<{ completed: ReviewItem; reinforcement: ReviewItem | null }>(
      `/api/v1/reviews/${reviewId}/complete`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
  }

  const list = loadLocalReviews();
  const target = list.find((r) => r.id === reviewId);
  const completed: ReviewItem = {
    ...(target ?? list[0]!),
    status: 'COMPLETED',
    completedAt: new Date().toISOString(),
    difficulty: input.difficulty,
    notes: input.notes ?? target?.notes ?? null,
    isOverdue: false,
  };

  let next = list.map((r) => (r.id === reviewId ? completed : r));
  let reinforcement: ReviewItem | null = null;
  if (input.difficulty === 4 && target) {
    reinforcement = {
      id: `rev-${crypto.randomUUID()}`,
      subjectId: target.subjectId,
      subjectName: target.subjectName,
      subjectColor: target.subjectColor,
      topicId: target.topicId,
      topicTitle: target.topicTitle,
      intervalDays: 1,
      dueAt: new Date(Date.now() + 86_400_000).toISOString(),
      completedAt: null,
      status: 'PENDING',
      difficulty: null,
      notes: 'Reforço automático 24h por dificuldade elevada.',
      isOverdue: false,
    };
    next = [reinforcement, ...next];
  }

  saveLocalReviews(next);
  return { completed, reinforcement };
}

export async function skipReview(isAuthenticated: boolean, reviewId: string): Promise<ReviewItem> {
  if (isAuthenticated) {
    return apiRequest<ReviewItem>(`/api/v1/reviews/${reviewId}/skip`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }
  const next = loadLocalReviews().map((r) =>
    r.id === reviewId ? { ...r, status: 'SKIPPED' as const, isOverdue: false } : r,
  );
  saveLocalReviews(next);
  return next.find((r) => r.id === reviewId)!;
}

export async function rescheduleReview(
  isAuthenticated: boolean,
  reviewId: string,
  dueAt: string,
): Promise<ReviewItem> {
  if (isAuthenticated) {
    return apiRequest<ReviewItem>(`/api/v1/reviews/${reviewId}/reschedule`, {
      method: 'POST',
      body: JSON.stringify({ dueAt }),
    });
  }
  const next = loadLocalReviews().map((r) =>
    r.id === reviewId
      ? {
          ...r,
          dueAt,
          status: 'PENDING' as const,
          completedAt: null,
          isOverdue: new Date(dueAt) < startOfToday(),
        }
      : r,
  );
  saveLocalReviews(next);
  return next.find((r) => r.id === reviewId)!;
}

export async function updateReviewIntervals(
  isAuthenticated: boolean,
  reviewIntervalsDays: number[],
): Promise<{ intervalsDays: number[] }> {
  if (isAuthenticated) {
    return apiRequest<{ intervalsDays: number[] }>('/api/v1/reviews/intervals', {
      method: 'PATCH',
      body: JSON.stringify({ reviewIntervalsDays }),
    });
  }
  const sorted = Array.from(new Set(reviewIntervalsDays)).sort((a, b) => a - b);
  try {
    window.localStorage.setItem(DEMO_INTERVALS_KEY, JSON.stringify(sorted));
  } catch {
    // Ignore
  }
  return { intervalsDays: sorted };
}

export async function deleteReview(isAuthenticated: boolean, reviewId: string): Promise<void> {
  if (isAuthenticated) {
    await apiRequest(`/api/v1/reviews/${reviewId}`, { method: 'DELETE' });
    return;
  }
  saveLocalReviews(loadLocalReviews().filter((r) => r.id !== reviewId));
}
