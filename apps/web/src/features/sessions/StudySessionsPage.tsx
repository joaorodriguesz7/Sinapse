import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  PlusCircle,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  computeNetStudySeconds,
  formatNetDuration,
  type StudyTimerMode,
  type StudyType,
} from '@sinapse/shared';
import { Badge, EmptyState, LiquidGlassSurface, MagneticButton, Skeleton, SurfaceCard } from '@sinapse/ui';
import { PageTransition } from '@/components/PageTransition';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import {
  createManualStudySession,
  deleteStudySession,
  fetchActiveStudySession,
  finishStudySession,
  listStudySessions,
  pauseStudySession,
  resumeStudySession,
  startStudySession,
} from '@/services/study-sessions.service';
import { listSubjects } from '@/services/subjects.service';

const STUDY_TYPES: Array<{ value: StudyType; label: string }> = [
  { value: 'THEORY', label: 'Teoria' },
  { value: 'QUESTIONS', label: 'Questões' },
  { value: 'REVIEW', label: 'Revisão' },
  { value: 'MOCK_EXAM', label: 'Simulado' },
];

export function StudySessionsPage({ embedded = false }: { embedded?: boolean }) {
  const { isAuthenticated, user } = useAuth();
  const { profile } = useWorkspace();
  const queryClient = useQueryClient();

  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [studyType, setStudyType] = useState<StudyType>('THEORY');
  const [timerMode, setTimerMode] = useState<StudyTimerMode>(
    () => user?.preferences.timerMode ?? profile?.payload.routine.timerMode ?? 'POMODORO',
  );
  const [pomodoroMinutes, setPomodoroMinutes] = useState(
    () => user?.preferences.pomodoroFocusMinutes ?? profile?.payload.routine.pomodoroFocusMinutes ?? 50,
  );
  const [notes, setNotes] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [fullscreenFocus, setFullscreenFocus] = useState(false);
  const [showOptionalSetup, setShowOptionalSetup] = useState(false);
  const [lastFinishedSession, setLastFinishedSession] = useState<{
    subjectName: string;
    netDurationSeconds: number;
  } | null>(null);

  // Filtros do histórico
  const [filterSubjectId, setFilterSubjectId] = useState('');
  const [filterStudyType, setFilterStudyType] = useState<'' | StudyType>('');

  // Modal de registro manual
  const [manualOpen, setManualOpen] = useState(false);
  const [manualSubjectId, setManualSubjectId] = useState('');
  const [manualStudyType, setManualStudyType] = useState<StudyType>('THEORY');
  const [manualStartLocal, setManualStartLocal] = useState(() => {
    const dt = new Date(Date.now() - 3_600_000);
    return new Date(dt.getTime() - dt.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  });
  const [manualDurationMin, setManualDurationMin] = useState(60);
  const [manualPausedMin, setManualPausedMin] = useState(0);
  const [manualNotes, setManualNotes] = useState('');

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects', isAuthenticated ? 'live' : 'demo'],
    queryFn: () => listSubjects(isAuthenticated),
  });

  const { data: activeSession = null } = useQuery({
    queryKey: ['active-study-session', isAuthenticated ? 'live' : 'demo'],
    queryFn: () => fetchActiveStudySession(isAuthenticated),
  });

  const {
    data: history = [],
    isLoading: isLoadingHistory,
    isError: isErrorHistory,
    refetch: refetchHistory,
  } = useQuery({
    queryKey: ['study-sessions', isAuthenticated ? 'live' : 'demo', filterSubjectId, filterStudyType],
    queryFn: () =>
      listStudySessions(isAuthenticated, {
        subjectId: filterSubjectId || undefined,
        studyType: filterStudyType || undefined,
      }),
  });

  useEffect(() => {
    if (!selectedSubjectId && subjects[0]) {
      setSelectedSubjectId(subjects[0].id);
    }
    if (!manualSubjectId && subjects[0]) {
      setManualSubjectId(subjects[0].id);
    }
  }, [subjects, selectedSubjectId, manualSubjectId]);

  useEffect(() => {
    if (!activeSession) return;
    setNotes(activeSession.notes ?? '');
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [activeSession]);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreenFocus(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, []);

  const invalidateAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ['active-study-session'] });
    await queryClient.invalidateQueries({ queryKey: ['study-sessions'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    await queryClient.invalidateQueries({ queryKey: ['subjects'] });
    await queryClient.invalidateQueries({ queryKey: ['goals'] });
  };

  const startMutation = useMutation({
    mutationFn: () =>
      startStudySession(isAuthenticated, {
        subjectId: selectedSubjectId || subjects[0]?.id || 'subj-const',
        topicId: selectedTopicId || null,
        studyType,
        mode: timerMode,
        notes,
      }),
    onSuccess: invalidateAll,
  });

  const pauseMutation = useMutation({
    mutationFn: (id: string) => pauseStudySession(isAuthenticated, id),
    onSuccess: invalidateAll,
  });

  const resumeMutation = useMutation({
    mutationFn: (id: string) => resumeStudySession(isAuthenticated, id),
    onSuccess: invalidateAll,
  });

  const finishMutation = useMutation({
    mutationFn: async (id: string) => {
      const snapshot = {
        subjectName: activeSession?.subjectName ?? selectedSubject?.name ?? 'Estudo',
        netDurationSeconds: netSeconds,
      };
      await finishStudySession(isAuthenticated, id, notes);
      return snapshot;
    },
    onSuccess: async (snapshot) => {
      setNotes('');
      setFullscreenFocus(false);
      setLastFinishedSession(snapshot);
      await invalidateAll();
    },
  });

  const manualMutation = useMutation({
    mutationFn: () => {
      const start = new Date(manualStartLocal);
      const totalGrossMin = Math.max(1, manualDurationMin + manualPausedMin);
      const end = new Date(start.getTime() + totalGrossMin * 60_000);
      return createManualStudySession(isAuthenticated, {
        subjectId: manualSubjectId || subjects[0]?.id || 'subj-const',
        topicId: null,
        studyType: manualStudyType,
        startedAtIso: start.toISOString(),
        endedAtIso: end.toISOString(),
        pausedMinutes: manualPausedMin,
        notes: manualNotes,
      });
    },
    onSuccess: async () => {
      setManualNotes('');
      setManualOpen(false);
      await invalidateAll();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteStudySession(isAuthenticated, id),
    onSuccess: invalidateAll,
  });

  const selectedSubject = useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId),
    [subjects, selectedSubjectId],
  );

  const netSeconds = activeSession
    ? computeNetStudySeconds(
        new Date(activeSession.startedAt).getTime(),
        nowMs,
        activeSession.pauseLog,
        activeSession.pausedAt ? new Date(activeSession.pausedAt).getTime() : null,
      )
    : 0;

  const isPaused = activeSession?.status === 'PAUSED';
  const pomodoroTargetSec = pomodoroMinutes * 60;
  const pomodoroRemainingSec = Math.max(0, pomodoroTargetSec - netSeconds);
  const pomodoroProgress =
    timerMode === 'POMODORO' || activeSession?.mode === 'POMODORO'
      ? Math.min(100, Math.round((netSeconds / Math.max(60, pomodoroTargetSec)) * 100))
      : 0;

  return (
    <PageTransition>
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          {!embedded ? (
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[var(--sinapse-text-secondary)]">
                Cronômetro de Horas Líquidas
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
                Sessão de Estudos
              </h1>
            </div>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <MagneticButton size="sm" variant="subtle" onClick={() => setManualOpen(true)}>
              <PlusCircle className="h-3.5 w-3.5 text-[var(--sinapse-accent)]" />
              Registro manual
            </MagneticButton>
            {activeSession ? (
              <MagneticButton
                size="sm"
                variant="glass"
                onClick={() => setFullscreenFocus(true)}
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Modo foco tela cheia
              </MagneticButton>
            ) : null}
          </div>
        </div>

        {lastFinishedSession ? (
          <LiquidGlassSurface
            variant="floating"
            className="flex flex-wrap items-center justify-between gap-3 p-4"
          >
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--sinapse-success)]" />
              <div>
                <p className="text-sm font-semibold text-[var(--sinapse-text-primary)]">
                  Sessão salva: {lastFinishedSession.subjectName} (
                  {formatNetDuration(lastFinishedSession.netDurationSeconds)})
                </p>
                <p className="text-xs text-[var(--sinapse-text-secondary)]">
                  Deseja complementar este bloco agora?
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/app/desempenho?tab=questions"
                className="rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--sinapse-text-primary)] hover:border-[var(--sinapse-accent)]/50"
              >
                Registrar questões
              </Link>
              <Link
                to="/app/desempenho?tab=mistakes"
                className="rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--sinapse-text-primary)] hover:border-[var(--sinapse-accent)]/50"
              >
                Caderno de erros
              </Link>
              <Link
                to="/app/revisoes"
                className="rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--sinapse-text-primary)] hover:border-[var(--sinapse-accent)]/50"
              >
                Revisões
              </Link>
              <button
                type="button"
                onClick={() => setLastFinishedSession(null)}
                aria-label="Fechar resumo da sessão"
                className="cursor-pointer rounded-lg p-1 text-[var(--sinapse-text-muted)] hover:text-[var(--sinapse-text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </LiquidGlassSurface>
        ) : null}

        {/* Painel Principal do Cronômetro */}
        <div className="grid gap-4 lg:grid-cols-12">
          <SurfaceCard elevated padding="lg" className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge tone={activeSession ? (isPaused ? 'warning' : 'success') : 'neutral'}>
                  {activeSession
                    ? isPaused
                      ? 'Pausado (não contabilizado)'
                      : 'Em andamento'
                    : 'Pronto para iniciar'}
                </Badge>
                {activeSession ? (
                  <Badge tone="accent">{activeSession.subjectName}</Badge>
                ) : null}
              </div>

              {!activeSession ? (
                <div className="inline-flex rounded-full border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-canvas)] p-1 text-xs">
                  {(['POMODORO', 'STOPWATCH'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTimerMode(m)}
                      className={`cursor-pointer rounded-full px-3 py-1 font-medium transition-colors ${
                        timerMode === m
                          ? 'bg-[var(--sinapse-accent)] text-[#09090B] font-semibold'
                          : 'text-[var(--sinapse-text-secondary)]'
                      }`}
                    >
                      {m === 'POMODORO' ? 'Pomodoro' : 'Cronômetro'}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-canvas)]/70 py-10">
              <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[var(--sinapse-text-secondary)]">
                {activeSession?.mode === 'POMODORO' || (!activeSession && timerMode === 'POMODORO')
                  ? `Foco líquido · Meta ${pomodoroMinutes}m`
                  : 'Tempo líquido acumulado'}
              </span>

              <div className="mt-3 font-mono text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">
                {formatNetDuration(netSeconds)}
              </div>

              {(activeSession?.mode === 'POMODORO' || (!activeSession && timerMode === 'POMODORO')) ? (
                <div className="mt-4 w-full max-w-xs space-y-1.5 px-6">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--sinapse-bg-surface)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#B8A6FF] to-[#86EFAC] transition-all"
                      style={{ width: `${pomodoroProgress}%` }}
                    />
                  </div>
                  <p className="text-center font-mono text-[11px] text-[var(--sinapse-text-muted)]">
                    Restante do bloco: {formatNetDuration(pomodoroRemainingSec)}
                  </p>
                </div>
              ) : null}
            </div>

            {activeSession ? (
              <div className="space-y-3">
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anotações da sessão (salvas ao finalizar)..."
                  className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--sinapse-text-primary)] focus:border-[var(--sinapse-accent)] focus:outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[var(--sinapse-text-secondary)]">
                    Pausas registradas: <strong className="font-mono">{activeSession.pauseLog.length}</strong> ·{' '}
                    Recuperável ao recarregar a página
                  </span>
                  <div className="flex items-center gap-2.5">
                    {isPaused ? (
                      <MagneticButton
                        variant="subtle"
                        onClick={() => resumeMutation.mutate(activeSession.id)}
                      >
                        <Play className="h-4 w-4" />
                        Retomar
                      </MagneticButton>
                    ) : (
                      <MagneticButton
                        variant="subtle"
                        onClick={() => pauseMutation.mutate(activeSession.id)}
                      >
                        <Pause className="h-4 w-4" />
                        Pausar
                      </MagneticButton>
                    )}
                    <MagneticButton
                      variant="primary"
                      onClick={() => finishMutation.mutate(activeSession.id)}
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                      Finalizar sessão
                    </MagneticButton>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex justify-end">
                <MagneticButton
                  variant="primary"
                  size="lg"
                  disabled={!subjects.length || startMutation.isPending}
                  onClick={() => startMutation.mutate()}
                >
                  <Play className="h-4 w-4 fill-current" />
                  Iniciar sessão líquida
                </MagneticButton>
              </div>
            )}
          </SurfaceCard>

          {/* Configuração da Sessão */}
          <SurfaceCard padding="lg" className="lg:col-span-5 space-y-4">
            <h2 className="text-sm font-semibold">Configuração do bloco</h2>

            <div>
              <label className="mb-1.5 block text-xs text-[var(--sinapse-text-secondary)]">
                Disciplina
              </label>
              <select
                disabled={Boolean(activeSession)}
                value={activeSession ? activeSession.subjectId : selectedSubjectId}
                onChange={(e) => {
                  setSelectedSubjectId(e.target.value);
                  setSelectedTopicId('');
                }}
                className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-3 py-2.5 text-sm text-[var(--sinapse-text-primary)] disabled:opacity-60"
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
              onClick={() => setShowOptionalSetup((prev) => !prev)}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-3 py-2 text-xs font-medium text-[var(--sinapse-text-secondary)] hover:text-[var(--sinapse-text-primary)]"
            >
              <span>Detalhes opcionais (assunto, tipo e modo)</span>
              {showOptionalSetup ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {showOptionalSetup || activeSession ? (
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--sinapse-text-secondary)]">
                    Assunto (opcional)
                  </label>
                  <select
                    disabled={Boolean(activeSession)}
                    value={activeSession ? (activeSession.topicId ?? '') : selectedTopicId}
                    onChange={(e) => setSelectedTopicId(e.target.value)}
                    className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-3 py-2.5 text-sm text-[var(--sinapse-text-primary)] disabled:opacity-60"
                  >
                    <option value="">Estudo geral da disciplina</option>
                    {(selectedSubject?.topics ?? []).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-[var(--sinapse-text-secondary)]">
                    Classificação
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {STUDY_TYPES.map((st) => {
                      const active = (activeSession?.studyType ?? studyType) === st.value;
                      return (
                        <button
                          key={st.value}
                          type="button"
                          disabled={Boolean(activeSession)}
                          onClick={() => setStudyType(st.value)}
                          className={`cursor-pointer rounded-xl border py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed ${
                            active
                              ? 'border-[var(--sinapse-accent)] bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-accent)]'
                              : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] text-[var(--sinapse-text-secondary)]'
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            {timerMode === 'POMODORO' && !activeSession ? (
              <div>
                <label className="mb-1.5 block text-xs text-[var(--sinapse-text-secondary)]">
                  Duração do bloco Pomodoro (minutos)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[25, 45, 50, 60].map((min) => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => setPomodoroMinutes(min)}
                      className={`cursor-pointer rounded-xl border py-2 font-mono text-xs ${
                        pomodoroMinutes === min
                          ? 'border-[var(--sinapse-accent)] bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-text-primary)] font-semibold'
                          : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] text-[var(--sinapse-text-secondary)]'
                      }`}
                    >
                      {min}m
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </SurfaceCard>
        </div>

        {/* Histórico de Sessões */}
        <SurfaceCard padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Histórico de estudos</h2>
              <p className="text-xs text-[var(--sinapse-text-secondary)]">
                Horas líquidas com pausas descontadas automaticamente
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterSubjectId}
                onChange={(e) => setFilterSubjectId(e.target.value)}
                className="rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-3 py-1.5 text-xs text-[var(--sinapse-text-primary)]"
              >
                <option value="">Todas as disciplinas</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                value={filterStudyType}
                onChange={(e) => setFilterStudyType(e.target.value as '' | StudyType)}
                className="rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-3 py-1.5 text-xs text-[var(--sinapse-text-primary)]"
              >
                <option value="">Todos os tipos</option>
                {STUDY_TYPES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isLoadingHistory ? (
            <div className="space-y-2.5">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : isErrorHistory ? (
            <EmptyState
              compact
              variant="error"
              icon={<Clock className="h-5 w-5" />}
              title="Erro ao carregar histórico"
              description="Não foi possível buscar suas sessões concluídas."
              action={
                <MagneticButton size="sm" variant="subtle" onClick={() => void refetchHistory()}>
                  Tentar novamente
                </MagneticButton>
              }
            />
          ) : history.length === 0 ? (
            <EmptyState
              compact
              variant={filterSubjectId || filterStudyType ? 'search' : 'empty'}
              icon={<Clock className="h-5 w-5" />}
              title={
                filterSubjectId || filterStudyType
                  ? 'Nenhuma sessão neste filtro'
                  : 'Nenhuma sessão concluída ainda'
              }
              description={
                filterSubjectId || filterStudyType
                  ? 'Limpe ou ajuste os filtros acima para visualizar outras sessões.'
                  : 'Inicie o cronômetro ou adicione um registro manual para acompanhar suas horas.'
              }
              action={
                filterSubjectId || filterStudyType ? (
                  <MagneticButton
                    size="sm"
                    variant="subtle"
                    onClick={() => {
                      setFilterSubjectId('');
                      setFilterStudyType('');
                    }}
                  >
                    Limpar filtros
                  </MagneticButton>
                ) : (
                  <MagneticButton size="sm" variant="primary" onClick={() => setManualOpen(true)}>
                    <PlusCircle className="h-3.5 w-3.5" />
                    Registrar manualmente
                  </MagneticButton>
                )
              }
            />
          ) : (
            <div className="space-y-2.5">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)]/75 px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.subjectColor }}
                      />
                      <span className="text-sm font-semibold">{item.subjectName}</span>
                      <Badge tone="neutral">
                        {STUDY_TYPES.find((t) => t.value === item.studyType)?.label ?? item.studyType}
                      </Badge>
                      {item.isManual ? <Badge tone="accent">Manual</Badge> : null}
                    </div>
                    {item.topicTitle ? (
                      <p className="mt-1 text-xs text-[var(--sinapse-text-secondary)]">
                        {item.topicTitle}
                      </p>
                    ) : null}
                    {item.notes ? (
                      <p className="mt-1 text-xs italic text-[var(--sinapse-text-muted)]">
                        "{item.notes}"
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-mono text-sm font-semibold text-[var(--sinapse-success)]">
                        {formatNetDuration(item.netDurationSeconds)}
                      </p>
                      <p className="flex items-center justify-end gap-1 text-[11px] text-[var(--sinapse-text-muted)]">
                        <Clock className="h-3 w-3" />
                        {new Date(item.startedAt).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(item.id)}
                      aria-label={`Remover sessão de ${item.subjectName}`}
                      className="cursor-pointer rounded-lg p-1.5 text-[var(--sinapse-text-muted)] hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>

      {/* Overlay Modo Foco em Tela Cheia */}
      <AnimatePresence>
        {fullscreenFocus && activeSession ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#09090B] p-6 text-[#F5F5F7]"
          >
            <div className="flex w-full max-w-4xl items-center justify-between">
              <Badge tone="accent">{activeSession.subjectName}</Badge>
              <button
                type="button"
                onClick={() => setFullscreenFocus(false)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-zinc-300 hover:text-white"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                Sair do foco (ESC)
              </button>
            </div>

            <div className="text-center">
              <p className="text-xs font-mono uppercase tracking-[0.25em] text-zinc-400">
                {isPaused ? 'Sessão pausada' : 'Modo Foco Imersivo'}
              </p>
              <div className="mt-4 font-mono text-[clamp(4rem,13vw,9rem)] font-semibold leading-none tracking-tight tabular-nums">
                {formatNetDuration(netSeconds)}
              </div>
              {activeSession.topicTitle ? (
                <p className="mt-4 text-sm text-zinc-400">{activeSession.topicTitle}</p>
              ) : null}
            </div>

            <LiquidGlassSurface variant="pill" className="px-4 py-2.5">
              <div className="flex items-center gap-3">
                {isPaused ? (
                  <MagneticButton
                    variant="subtle"
                    onClick={() => resumeMutation.mutate(activeSession.id)}
                  >
                    <Play className="h-4 w-4" />
                    Retomar
                  </MagneticButton>
                ) : (
                  <MagneticButton
                    variant="subtle"
                    onClick={() => pauseMutation.mutate(activeSession.id)}
                  >
                    <Pause className="h-4 w-4" />
                    Pausar
                  </MagneticButton>
                )}
                <MagneticButton
                  variant="primary"
                  onClick={() => finishMutation.mutate(activeSession.id)}
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Finalizar
                </MagneticButton>
              </div>
            </LiquidGlassSurface>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Modal Liquid Glass: Registro Manual */}
      <AnimatePresence>
        {manualOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-sm"
            onClick={() => setManualOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              className="w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <LiquidGlassSurface variant="modal" className="p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Registro manual de sessão</h2>
                  <button
                    type="button"
                    onClick={() => setManualOpen(false)}
                    className="rounded-full p-1 text-[var(--sinapse-text-secondary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                      Disciplina
                    </label>
                    <select
                      value={manualSubjectId}
                      onChange={(e) => setManualSubjectId(e.target.value)}
                      className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2.5 text-sm text-[var(--sinapse-text-primary)]"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                        Tipo
                      </label>
                      <select
                        value={manualStudyType}
                        onChange={(e) => setManualStudyType(e.target.value as StudyType)}
                        className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)]"
                      >
                        {STUDY_TYPES.map((st) => (
                          <option key={st.value} value={st.value}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                        Início
                      </label>
                      <input
                        type="datetime-local"
                        value={manualStartLocal}
                        onChange={(e) => setManualStartLocal(e.target.value)}
                        className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-2.5 py-2 text-xs text-[var(--sinapse-text-primary)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                        Duração líquida (min)
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={720}
                        value={manualDurationMin}
                        onChange={(e) => setManualDurationMin(Number(e.target.value))}
                        className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                        Pausas (min)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={240}
                        value={manualPausedMin}
                        onChange={(e) => setManualPausedMin(Number(e.target.value))}
                        className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                      Observações
                    </label>
                    <textarea
                      rows={2}
                      value={manualNotes}
                      onChange={(e) => setManualNotes(e.target.value)}
                      placeholder="Resumo do que foi estudado..."
                      className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)]"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <MagneticButton variant="ghost" size="sm" onClick={() => setManualOpen(false)}>
                      Cancelar
                    </MagneticButton>
                    <MagneticButton
                      variant="primary"
                      size="sm"
                      disabled={manualMutation.isPending}
                      onClick={() => manualMutation.mutate()}
                    >
                      Salvar registro
                    </MagneticButton>
                  </div>
                </div>
              </LiquidGlassSurface>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </PageTransition>
  );
}
