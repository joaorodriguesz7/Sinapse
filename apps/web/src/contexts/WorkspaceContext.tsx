import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  activeTimerStateSchema,
  type ActiveTimerState,
  type OnboardingPayload,
  type OnboardingPreviewResponse,
} from '@sinapse/shared';

export interface StoredWorkspaceProfile {
  completedAtIso: string;
  payload: OnboardingPayload;
  preview: OnboardingPreviewResponse | null;
}

export interface RecordedDemoSession {
  id: string;
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  topicTitle: string;
  studyType: ActiveTimerState['studyType'];
  netSeconds: number;
  finishedAtIso: string;
  notes: string;
}

interface WorkspaceContextValue {
  profile: StoredWorkspaceProfile | null;
  saveOnboardingProfile: (
    payload: OnboardingPayload,
    preview: OnboardingPreviewResponse | null,
  ) => void;
  clearOnboardingProfile: () => void;
  completedPlanTaskIds: string[];
  togglePlanTaskCompleted: (taskId: string) => void;
  activeTimer: ActiveTimerState | null;
  setActiveTimer: (state: ActiveTimerState | null) => void;
  recordedDemoSessions: RecordedDemoSession[];
  addRecordedDemoSession: (session: RecordedDemoSession) => void;
  isQuickSessionOpen: boolean;
  openQuickSession: (prefillSubjectId?: string) => void;
  closeQuickSession: () => void;
  prefillSubjectId: string | undefined;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const PROFILE_KEY = 'sinapse:workspace-profile:v1';
const PLAN_DONE_KEY = 'sinapse:demo-plan-done:v1';
const ACTIVE_TIMER_KEY = 'sinapse:active-timer:v1';
const RECORDED_SESSIONS_KEY = 'sinapse:demo-recorded-sessions:v1';

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<StoredWorkspaceProfile | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(PROFILE_KEY);
      return raw ? (JSON.parse(raw) as StoredWorkspaceProfile) : null;
    } catch {
      return null;
    }
  });

  const [completedPlanTaskIds, setCompletedPlanTaskIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return ['plan-1', 'plan-2'];
    try {
      const raw = window.localStorage.getItem(PLAN_DONE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : ['plan-1', 'plan-2'];
    } catch {
      return ['plan-1', 'plan-2'];
    }
  });

  const [activeTimer, setActiveTimerState] = useState<ActiveTimerState | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(ACTIVE_TIMER_KEY);
      if (!raw) return null;
      const parsed = activeTimerStateSchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  });

  const [recordedDemoSessions, setRecordedDemoSessions] = useState<RecordedDemoSession[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(RECORDED_SESSIONS_KEY);
      return raw ? (JSON.parse(raw) as RecordedDemoSession[]) : [];
    } catch {
      return [];
    }
  });

  const [isQuickSessionOpen, setIsQuickSessionOpen] = useState(false);
  const [prefillSubjectId, setPrefillSubjectId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (typeof window.localStorage?.setItem !== 'function') return;
    if (activeTimer) {
      window.localStorage.setItem(ACTIVE_TIMER_KEY, JSON.stringify(activeTimer));
    } else {
      window.localStorage.removeItem(ACTIVE_TIMER_KEY);
    }
  }, [activeTimer]);

  const saveOnboardingProfile = useCallback(
    (payload: OnboardingPayload, preview: OnboardingPreviewResponse | null) => {
      const next: StoredWorkspaceProfile = {
        completedAtIso: new Date().toISOString(),
        payload,
        preview,
      };
      setProfile(next);
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    },
    [],
  );

  const clearOnboardingProfile = useCallback(() => {
    setProfile(null);
    window.localStorage.removeItem(PROFILE_KEY);
  }, []);

  const togglePlanTaskCompleted = useCallback((taskId: string) => {
    setCompletedPlanTaskIds((prev) => {
      const next = prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId];
      window.localStorage.setItem(PLAN_DONE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const setActiveTimer = useCallback((state: ActiveTimerState | null) => {
    setActiveTimerState(state);
  }, []);

  const addRecordedDemoSession = useCallback((session: RecordedDemoSession) => {
    setRecordedDemoSessions((prev) => {
      const next = [session, ...prev].slice(0, 20);
      window.localStorage.setItem(RECORDED_SESSIONS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const openQuickSession = useCallback((subjectId?: string) => {
    setPrefillSubjectId(subjectId);
    setIsQuickSessionOpen(true);
  }, []);

  const closeQuickSession = useCallback(() => {
    setIsQuickSessionOpen(false);
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        profile,
        saveOnboardingProfile,
        clearOnboardingProfile,
        completedPlanTaskIds,
        togglePlanTaskCompleted,
        activeTimer,
        setActiveTimer,
        recordedDemoSessions,
        addRecordedDemoSession,
        isQuickSessionOpen,
        openQuickSession,
        closeQuickSession,
        prefillSubjectId,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace deve ser usado dentro de WorkspaceProvider');
  }
  return ctx;
}
