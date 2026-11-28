import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, ChevronDown, ChevronRight, Pause, Play, Square, X } from 'lucide-react';
import {
  computeNetStudySeconds,
  formatNetDuration,
  type ActiveTimerState,
  type StudyTimerMode,
  type StudyType,
} from '@sinapse/shared';
import { Badge, LiquidGlassSurface, MagneticButton } from '@sinapse/ui';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import {
  finishStudySession,
  pauseStudySession,
  resumeStudySession,
  startStudySession,
} from '@/services/study-sessions.service';
import { listSubjects } from '@/services/subjects.service';

const STUDY_TYPE_OPTIONS: Array<{ value: StudyType; label: string }> = [
  { value: 'THEORY', label: 'Teoria' },
  { value: 'QUESTIONS', label: 'Questões' },
  { value: 'REVIEW', label: 'Revisão' },
  { value: 'MOCK_EXAM', label: 'Simulado' },
];

const DEFAULT_SUBJECTS = [
  { id: 'subj-const', name: 'Direito Constitucional', color: '#B8A6FF' },
  { id: 'subj-adm', name: 'Direito Administrativo', color: '#7DD3FC' },
  { id: 'subj-port', name: 'Língua Portuguesa', color: '#86EFAC' },
  { id: 'subj-rlm', name: 'Raciocínio Lógico', color: '#FCD34D' },
];

/**
 * Modal Liquid Glass de Início Rápido de Sessão com cronômetro baseado em timestamps reais
 * e registro de pausas (nunca contabiliza períodos pausados e sobrevive a reloads).
 */
export function QuickSessionModal() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const {
    isQuickSessionOpen,
    closeQuickSession,
    prefillSubjectId,
    profile,
    activeTimer,
    setActiveTimer,
    addRecordedDemoSession,
  } = useWorkspace();

  const [showOptions, setShowOptions] = useState(false);
  const [lastFinishedSeconds, setLastFinishedSeconds] = useState(0);

  const { data: liveSubjects = [] } = useQuery({
    queryKey: ['subjects', isAuthenticated ? 'live' : 'demo'],
    queryFn: () => listSubjects(isAuthenticated),
    enabled: isQuickSessionOpen || isAuthenticated,
  });

  const subjects = useMemo(() => {
    if (liveSubjects.length > 0) {
      return liveSubjects.map((s) => ({ id: s.id, name: s.name, color: s.color }));
    }
    if (profile?.payload.subjects.length) {
      return profile.payload.subjects.map((s) => ({ id: s.id, name: s.name, color: s.color }));
    }
    return DEFAULT_SUBJECTS;
  }, [liveSubjects, profile]);

  const [selectedSubjectId, setSelectedSubjectId] = useState(
    () => prefillSubjectId ?? subjects[0]?.id ?? 'subj-const',
  );
  const [topicTitle, setTopicTitle] = useState('');
  const [studyType, setStudyType] = useState<StudyType>('THEORY');
  const [mode, setMode] = useState<StudyTimerMode>(
    () => profile?.payload.routine.timerMode ?? 'POMODORO',
  );
  const [notes, setNotes] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (prefillSubjectId) {
      setSelectedSubjectId(prefillSubjectId);
    }
  }, [prefillSubjectId]);

  useEffect(() => {
    if (!activeTimer) return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(interval);
  }, [activeTimer]);

  const netSeconds = activeTimer
    ? computeNetStudySeconds(
        activeTimer.startedAtMs,
        nowMs,
        activeTimer.pauses,
        activeTimer.activePauseStartedAtMs,
      )
    : 0;

  const isPaused = Boolean(activeTimer?.activePauseStartedAtMs);

  const handleStart = async () => {
    const subj = subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0]!;
    const now = Date.now();
    let sessionId = `sess-${now}`;

    if (isAuthenticated) {
      const created = await startStudySession(true, {
        subjectId: subj.id,
        topicId: null,
        studyType,
        mode,
        notes: notes.trim(),
      });
      sessionId = created.id;
      await queryClient.invalidateQueries({ queryKey: ['active-study-session'] });
    }

    const nextTimer: ActiveTimerState = {
      sessionId,
      subjectId: subj.id,
      subjectName: subj.name,
      subjectColor: subj.color,
      topicTitle: topicTitle.trim(),
      studyType,
      mode,
      pomodoroFocusMinutes: profile?.payload.routine.pomodoroFocusMinutes ?? 50,
      startedAtMs: now,
      pauses: [],
      activePauseStartedAtMs: null,
      notes: notes.trim(),
    };
    setNowMs(now);
    setActiveTimer(nextTimer);
    setSavedNotice(false);
  };

  const handlePauseToggle = async () => {
    if (!activeTimer) return;
    const now = Date.now();
    if (activeTimer.activePauseStartedAtMs === null) {
      if (isAuthenticated) {
        await pauseStudySession(true, activeTimer.sessionId);
      }
      setActiveTimer({
        ...activeTimer,
        activePauseStartedAtMs: now,
      });
    } else {
      if (isAuthenticated) {
        await resumeStudySession(true, activeTimer.sessionId);
      }
      setActiveTimer({
        ...activeTimer,
        pauses: [
          ...activeTimer.pauses,
          { pausedAtMs: activeTimer.activePauseStartedAtMs, resumedAtMs: now },
        ],
        activePauseStartedAtMs: null,
      });
    }
    setNowMs(now);
  };

  const handleFinish = async () => {
    if (!activeTimer) return;
    const now = Date.now();
    const finalSeconds = computeNetStudySeconds(
      activeTimer.startedAtMs,
      now,
      activeTimer.pauses,
      activeTimer.activePauseStartedAtMs,
    );

    if (isAuthenticated) {
      await finishStudySession(true, activeTimer.sessionId, notes || activeTimer.notes);
      await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      await queryClient.invalidateQueries({ queryKey: ['study-sessions'] });
      await queryClient.invalidateQueries({ queryKey: ['active-study-session'] });
      await queryClient.invalidateQueries({ queryKey: ['goals'] });
      await queryClient.invalidateQueries({ queryKey: ['subjects'] });
    } else {
      addRecordedDemoSession({
        id: activeTimer.sessionId,
        subjectId: activeTimer.subjectId,
        subjectName: activeTimer.subjectName,
        subjectColor: activeTimer.subjectColor,
        topicTitle: activeTimer.topicTitle || 'Sessão livre de foco',
        studyType: activeTimer.studyType,
        netSeconds: Math.max(1, finalSeconds),
        finishedAtIso: new Date(now).toISOString(),
        notes: notes || activeTimer.notes,
      });
    }

    setActiveTimer(null);
    setLastFinishedSeconds(Math.max(1, finalSeconds));
    setSavedNotice(true);
    setNotes('');
    setTopicTitle('');
  };

  return (
    <AnimatePresence>
      {isQuickSessionOpen ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-sm"
          onClick={closeQuickSession}
          role="dialog"
          aria-modal="true"
          aria-label="Cronômetro de sessão de estudos"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <LiquidGlassSurface variant="modal" className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Badge tone="accent" className="mb-2">
                    Modo foco
                  </Badge>
                  <h2 className="text-xl font-semibold tracking-tight text-[var(--sinapse-text-primary)]">
                    {activeTimer ? activeTimer.subjectName : 'Iniciar sessão de estudos'}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--sinapse-text-secondary)]">
                    Pausas não entram no tempo líquido e sua contagem fica salva automaticamente.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeQuickSession}
                  aria-label="Fechar modal"
                  className="rounded-full p-1.5 text-[var(--sinapse-text-secondary)] hover:bg-[var(--sinapse-accent-soft)] hover:text-[var(--sinapse-text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {savedNotice ? (
                <div className="mt-5 space-y-2.5 rounded-2xl border border-[var(--sinapse-success)]/30 bg-[var(--sinapse-success-soft)] px-4 py-3 text-xs text-[var(--sinapse-success)]">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      Sessão registrada ({formatNetDuration(lastFinishedSeconds)} líquidos).
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        closeQuickSession();
                        navigate('/app/desempenho?tab=questions');
                      }}
                      className="cursor-pointer rounded-full border border-[var(--sinapse-success)]/40 px-3 py-1 text-[11px] font-medium hover:bg-[var(--sinapse-success)]/15"
                    >
                      Registrar questões
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        closeQuickSession();
                        navigate('/app/revisoes');
                      }}
                      className="cursor-pointer rounded-full border border-[var(--sinapse-success)]/40 px-3 py-1 text-[11px] font-medium hover:bg-[var(--sinapse-success)]/15"
                    >
                      Ver revisões
                    </button>
                  </div>
                </div>
              ) : null}

              {activeTimer ? (
                <div className="mt-6 space-y-5">
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)]/75 py-8">
                    <span className="text-[11px] uppercase tracking-[0.18em] text-[var(--sinapse-text-secondary)]">
                      {isPaused ? 'Sessão pausada' : `${activeTimer.mode === 'POMODORO' ? 'Pomodoro ativo' : 'Cronômetro líquido'}`}
                    </span>
                    <div className="mt-2 font-mono text-5xl font-semibold tracking-tight tabular-nums text-[var(--sinapse-text-primary)]">
                      {formatNetDuration(netSeconds)}
                    </div>
                    <span className="mt-2 text-xs text-[var(--sinapse-text-secondary)]">
                      {activeTimer.topicTitle || 'Bloco focado'} · Pausas registradas: {activeTimer.pauses.length}
                    </span>
                  </div>

                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Anotações rápidas sobre o bloco de estudo..."
                    rows={2}
                    className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)]/70 px-3.5 py-2.5 text-sm text-[var(--sinapse-text-primary)] placeholder:text-[var(--sinapse-text-muted)] focus:border-[var(--sinapse-accent)] focus:outline-none"
                  />

                  <div className="flex items-center justify-end gap-3">
                    <MagneticButton variant="subtle" onClick={handlePauseToggle}>
                      {isPaused ? (
                        <>
                          <Play className="h-4 w-4" />
                          Retomar
                        </>
                      ) : (
                        <>
                          <Pause className="h-4 w-4" />
                          Pausar
                        </>
                      )}
                    </MagneticButton>
                    <MagneticButton variant="primary" onClick={handleFinish}>
                      <Square className="h-3.5 w-3.5 fill-current" />
                      Finalizar sessão
                    </MagneticButton>
                  </div>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--sinapse-text-secondary)]">
                      Disciplina
                    </label>
                    <select
                      value={selectedSubjectId}
                      onChange={(e) => setSelectedSubjectId(e.target.value)}
                      className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--sinapse-text-primary)] focus:border-[var(--sinapse-accent)] focus:outline-none"
                    >
                      {subjects.map((subj) => (
                        <option key={subj.id} value={subj.id}>
                          {subj.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowOptions((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--sinapse-accent)] hover:underline"
                  >
                    {showOptions ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                    Detalhes opcionais (assunto, tipo e modo)
                  </button>

                  {showOptions ? (
                    <div className="space-y-4 rounded-2xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)]/50 p-3.5">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-[var(--sinapse-text-secondary)]">
                          Assunto / Tópico (opcional)
                        </label>
                        <input
                          value={topicTitle}
                          onChange={(e) => setTopicTitle(e.target.value)}
                          placeholder="Ex.: Controle de Constitucionalidade"
                          className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--sinapse-text-primary)] placeholder:text-[var(--sinapse-text-muted)] focus:border-[var(--sinapse-accent)] focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1.5 block text-xs font-medium text-[var(--sinapse-text-secondary)]">
                            Tipo de estudo
                          </label>
                          <div className="grid grid-cols-2 gap-1.5">
                            {STUDY_TYPE_OPTIONS.map((opt) => (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => setStudyType(opt.value)}
                                className={`cursor-pointer rounded-xl border px-2.5 py-2 text-xs font-medium transition-colors ${
                                  studyType === opt.value
                                    ? 'border-[var(--sinapse-accent)] bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-accent)]'
                                    : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] text-[var(--sinapse-text-secondary)]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs font-medium text-[var(--sinapse-text-secondary)]">
                            Modo do relógio
                          </label>
                          <div className="grid grid-cols-1 gap-1.5">
                            {(['POMODORO', 'STOPWATCH'] as const).map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => setMode(m)}
                                className={`cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                                  mode === m
                                    ? 'border-[var(--sinapse-accent)] bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-accent)]'
                                    : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] text-[var(--sinapse-text-secondary)]'
                                }`}
                              >
                                {m === 'POMODORO'
                                  ? `Pomodoro (${profile?.payload.routine.pomodoroFocusMinutes ?? 50}m)`
                                  : 'Cronômetro livre'}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  <div className="flex justify-end pt-2">
                    <MagneticButton variant="primary" onClick={handleStart}>
                      <Play className="h-4 w-4 fill-current" />
                      Começar cronômetro
                    </MagneticButton>
                  </div>
                </div>
              )}
            </LiquidGlassSurface>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
