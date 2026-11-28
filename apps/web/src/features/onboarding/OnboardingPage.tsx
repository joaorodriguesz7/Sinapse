import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import {
  DEFAULT_REVIEW_INTERVALS_DAYS,
  DEFAULT_TIMEZONE,
  onboardingPayloadSchema,
  type OnboardingPayload,
  type OnboardingSubject,
  type StudyObjective,
} from '@sinapse/shared';
import { LiquidGlassSurface, MagneticButton, SinapseLogo } from '@sinapse/ui';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { submitOnboardingPreview } from '@/services/dashboard.service';
import { StepExamDate } from './StepExamDate';
import { StepGoals } from './StepGoals';
import { StepObjective } from './StepObjective';
import { StepRoutine } from './StepRoutine';
import { StepSubjects } from './StepSubjects';

const INITIAL_SUBJECTS: OnboardingSubject[] = [
  { id: 'subj-1', name: 'Direito Constitucional', color: '#B8A6FF', icon: 'scale', priority: 5, weight: 2 },
  { id: 'subj-2', name: 'Língua Portuguesa', color: '#86EFAC', icon: 'book', priority: 4, weight: 1.5 },
  { id: 'subj-3', name: 'Raciocínio Lógico', color: '#FCD34D', icon: 'brain', priority: 3, weight: 1 },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, refreshUser } = useAuth();
  const { theme, glassQuality, setTheme, setGlassQuality } = useTheme();
  const { saveOnboardingProfile, profile } = useWorkspace();

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [studentName, setStudentName] = useState(
    () => profile?.payload.studentName ?? 'Estudante',
  );
  const [objective, setObjective] = useState<StudyObjective>(
    () => profile?.payload.objective ?? 'PUBLIC_EXAM',
  );
  const [goals, setGoals] = useState(
    () =>
      profile?.payload.goals ?? {
        dailyHoursTarget: 3,
        weeklyHoursTarget: 18,
        availableWeekdays: [1, 2, 3, 4, 5, 6],
      },
  );
  const [subjects, setSubjects] = useState<OnboardingSubject[]>(
    () => profile?.payload.subjects ?? INITIAL_SUBJECTS,
  );
  const [exam, setExam] = useState<{
    hasExamDate: boolean;
    examTitle: string;
    institution: string;
    examDateIso: string | null;
  }>(() => ({
    hasExamDate: profile?.payload.exam.hasExamDate ?? true,
    examTitle: profile?.payload.exam.examTitle ?? 'Objetivo Principal',
    institution: profile?.payload.exam.institution ?? '',
    examDateIso:
      profile?.payload.exam.examDateIso ??
      new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10),
  }));

  const [preferredPeriod, setPreferredPeriod] = useState<
    'MORNING' | 'AFTERNOON' | 'NIGHT' | 'FLEXIBLE'
  >(() => profile?.payload.routine.preferredPeriod ?? 'MORNING');
  const [timerMode, setTimerMode] = useState<'STOPWATCH' | 'POMODORO'>(
    () => profile?.payload.routine.timerMode ?? 'POMODORO',
  );
  const [pomodoroFocusMinutes, setPomodoroFocusMinutes] = useState(
    () => profile?.payload.routine.pomodoroFocusMinutes ?? 50,
  );

  const totalSteps = 5;

  const goNext = () => {
    setErrorMessage(null);
    if (step < totalSteps - 1) {
      setDirection(1);
      setStep((s) => s + 1);
    }
  };

  const goBack = () => {
    setErrorMessage(null);
    if (step > 0) {
      setDirection(-1);
      setStep((s) => s - 1);
    }
  };

  const handleFinish = async () => {
    setErrorMessage(null);

    const candidate: OnboardingPayload = {
      studentName: studentName.trim() || 'Estudante',
      objective,
      goals,
      subjects,
      exam: {
        hasExamDate: exam.hasExamDate,
        examTitle: exam.examTitle,
        institution: exam.institution,
        examDateIso: exam.hasExamDate && exam.examDateIso ? new Date(exam.examDateIso).toISOString() : null,
      },
      routine: {
        preferredPeriod,
        timerMode,
        pomodoroFocusMinutes,
        pomodoroBreakMinutes: 10,
        reviewIntervalsDays: [...DEFAULT_REVIEW_INTERVALS_DAYS],
        timezone: DEFAULT_TIMEZONE,
        theme: theme === 'light' ? 'LIGHT' : 'DARK',
        glassQuality: glassQuality === 'low' ? 'LOW' : 'HIGH',
      },
    };

    const parsed = onboardingPayloadSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrorMessage('Revise os campos obrigatórios antes de concluir.');
      return;
    }

    setIsGenerating(true);
    try {
      const preview = await submitOnboardingPreview(parsed.data, isAuthenticated);
      saveOnboardingProfile(parsed.data, preview);
      if (isAuthenticated) {
        await refreshUser();
        await queryClient.invalidateQueries();
      }
      navigate('/app');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="sinapse-ambient-backdrop flex min-h-screen flex-col justify-between bg-[var(--sinapse-bg-canvas)] px-4 py-6 text-[var(--sinapse-text-primary)] sm:px-6">
      {/* Cabeçalho minimalista */}
      <header className="relative z-10 mx-auto flex w-full max-w-3xl items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="cursor-pointer focus-visible:outline-none"
        >
          <SinapseLogo size={24} showWordmark />
        </button>

        <button
          type="button"
          onClick={() => navigate('/app')}
          className="cursor-pointer text-xs font-medium text-[var(--sinapse-text-secondary)] hover:text-[var(--sinapse-text-primary)]"
        >
          Ir direto ao Dashboard
        </button>
      </header>

      {/* Container fluido VEED-inspired */}
      <main className="relative z-10 mx-auto my-8 w-full max-w-3xl">
        {/* Barra de progresso líquida */}
        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between text-xs text-[var(--sinapse-text-secondary)]">
            <span>Configuração do Workspace</span>
            <span className="font-mono tabular-nums">{Math.round(((step + 1) / totalSteps) * 100)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--sinapse-bg-surface)]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#B8A6FF] to-[#86EFAC]"
              initial={false}
              animate={{ width: `${((step + 1) / totalSteps) * 100}%` }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </div>

        <LiquidGlassSurface variant="modal" className="p-6 sm:p-8">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              initial={{ opacity: 0, x: direction > 0 ? 24 : -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction > 0 ? -24 : 24 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {step === 0 ? (
                <StepObjective
                  studentName={studentName}
                  onStudentNameChange={setStudentName}
                  value={objective}
                  onChange={setObjective}
                />
              ) : null}
              {step === 1 ? (
                <StepGoals
                  dailyHoursTarget={goals.dailyHoursTarget}
                  weeklyHoursTarget={goals.weeklyHoursTarget}
                  availableWeekdays={goals.availableWeekdays}
                  onChange={setGoals}
                />
              ) : null}
              {step === 2 ? (
                <StepSubjects objective={objective} subjects={subjects} onChange={setSubjects} />
              ) : null}
              {step === 3 ? (
                <StepExamDate
                  hasExamDate={exam.hasExamDate}
                  examTitle={exam.examTitle}
                  institution={exam.institution}
                  examDateIso={exam.examDateIso}
                  onChange={setExam}
                />
              ) : null}
              {step === 4 ? (
                <StepRoutine
                  preferredPeriod={preferredPeriod}
                  timerMode={timerMode}
                  pomodoroFocusMinutes={pomodoroFocusMinutes}
                  theme={theme}
                  glassQuality={glassQuality}
                  timezone={DEFAULT_TIMEZONE}
                  onChange={(next) => {
                    setPreferredPeriod(next.preferredPeriod);
                    setTimerMode(next.timerMode);
                    setPomodoroFocusMinutes(next.pomodoroFocusMinutes);
                    setTheme(next.theme);
                    setGlassQuality(next.glassQuality);
                  }}
                />
              ) : null}
            </motion.div>
          </AnimatePresence>

          {errorMessage ? (
            <p className="mt-4 text-xs text-rose-400">{errorMessage}</p>
          ) : null}

          <div className="mt-8 flex items-center justify-between border-t border-[var(--sinapse-border)] pt-5">
            <MagneticButton
              type="button"
              variant="ghost"
              size="md"
              onClick={goBack}
              disabled={step === 0 || isGenerating}
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </MagneticButton>

            {step < totalSteps - 1 ? (
              <div className="flex items-center gap-2.5">
                {step >= 3 ? (
                  <button
                    type="button"
                    onClick={() => void handleFinish()}
                    disabled={isGenerating}
                    className="cursor-pointer rounded-full border border-[var(--sinapse-border)] px-3.5 py-2 text-xs font-medium text-[var(--sinapse-text-secondary)] hover:text-[var(--sinapse-text-primary)] disabled:opacity-50"
                  >
                    Pular e começar agora
                  </button>
                ) : null}
                <MagneticButton type="button" variant="primary" size="md" onClick={goNext}>
                  Continuar
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>
              </div>
            ) : (
              <MagneticButton
                type="button"
                variant="primary"
                size="md"
                onClick={() => void handleFinish()}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>
                    <Sparkles className="h-4 w-4 animate-spin" />
                    Gerando workspace...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    Gerar meu Dashboard
                  </>
                )}
              </MagneticButton>
            )}
          </div>
        </LiquidGlassSurface>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-3xl text-center text-[11px] text-[var(--sinapse-text-muted)]">
        Seus ajustes são aplicados imediatamente ao Dashboard e podem ser editados a qualquer momento.
      </footer>
    </div>
  );
}
