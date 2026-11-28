import { z } from 'zod';

export const studyObjectiveSchema = z.enum([
  'PUBLIC_EXAM',
  'UNIVERSITY',
  'CERTIFICATION',
  'PERSONAL_LEARNING',
  'OTHER',
]);

export type StudyObjective = z.infer<typeof studyObjectiveSchema>;

export const studyObjectiveLabels: Record<StudyObjective, { title: string; subtitle: string }> = {
  PUBLIC_EXAM: {
    title: 'Concurso público',
    subtitle: 'Edital verticalizado, bancas, revisões 24h/7d/15d/30d e simulados.',
  },
  UNIVERSITY: {
    title: 'Universidade',
    subtitle: 'Disciplinas do semestre, provas, listas de exercícios e entregas.',
  },
  CERTIFICATION: {
    title: 'Certificação',
    subtitle: 'Trilha focada por domínio técnico, simulados e caderno de erros.',
  },
  PERSONAL_LEARNING: {
    title: 'Aprendizado pessoal',
    subtitle: 'Constância diária, leitura ativa, idiomas e projetos autorais.',
  },
  OTHER: {
    title: 'Outros',
    subtitle: 'Workspace flexível adaptado à sua própria metodologia de estudo.',
  },
};

export const onboardingSubjectSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(2, 'Informe ao menos 2 caracteres').max(80),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Cor hexadecimal inválida'),
  icon: z.string().min(1).max(32).default('book'),
  priority: z.number().int().min(1).max(5).default(3),
  weight: z.number().min(0.5).max(5).default(1),
});

export type OnboardingSubject = z.infer<typeof onboardingSubjectSchema>;

export const onboardingGoalsSchema = z.object({
  dailyHoursTarget: z.number().min(0.5).max(16),
  weeklyHoursTarget: z.number().min(1).max(96),
  availableWeekdays: z.array(z.number().int().min(0).max(6)).min(1, 'Selecione ao menos um dia'),
});

export const onboardingExamSchema = z.object({
  hasExamDate: z.boolean(),
  examTitle: z.string().trim().max(120).optional().default(''),
  institution: z.string().trim().max(80).optional().default(''),
  examDateIso: z.string().optional().nullable(),
});

export const preferredPeriodSchema = z.enum(['MORNING', 'AFTERNOON', 'NIGHT', 'FLEXIBLE']);
export const timerModePreferenceSchema = z.enum(['STOPWATCH', 'POMODORO']);
export const themePreferenceSchema = z.enum(['DARK', 'LIGHT']);
export const glassQualitySchema = z.enum(['HIGH', 'LOW']);

export const onboardingRoutineSchema = z.object({
  preferredPeriod: preferredPeriodSchema.default('MORNING'),
  timerMode: timerModePreferenceSchema.default('POMODORO'),
  pomodoroFocusMinutes: z.number().int().min(15).max(90).default(50),
  pomodoroBreakMinutes: z.number().int().min(5).max(30).default(10),
  reviewIntervalsDays: z.array(z.number().int().min(1).max(365)).min(1).default([1, 7, 15, 30, 60]),
  timezone: z.string().min(3).max(64).default('America/Sao_Paulo'),
  theme: themePreferenceSchema.default('DARK'),
  glassQuality: glassQualitySchema.default('HIGH'),
});

export const onboardingPayloadSchema = z.object({
  studentName: z.string().trim().min(2).max(80).default('Estudante'),
  objective: studyObjectiveSchema,
  goals: onboardingGoalsSchema,
  subjects: z.array(onboardingSubjectSchema).min(1, 'Adicione pelo menos 1 disciplina').max(20),
  exam: onboardingExamSchema,
  routine: onboardingRoutineSchema,
});

export type OnboardingPayload = z.infer<typeof onboardingPayloadSchema>;

export const onboardingSubjectAllocationSchema = z.object({
  subjectId: z.string(),
  subjectName: z.string(),
  color: z.string(),
  weeklyMinutes: z.number().int().nonnegative(),
  sharePercent: z.number().min(0).max(100),
});

export const onboardingPreviewResponseSchema = z.object({
  generatedAtIso: z.string(),
  objective: studyObjectiveSchema,
  recommendedWeeklyHours: z.number(),
  recommendedDailyMinutes: z.number().int(),
  daysUntilExam: z.number().int().nullable(),
  projectedTotalHoursUntilExam: z.number().nullable(),
  subjectAllocations: z.array(onboardingSubjectAllocationSchema),
  reviewScheduleDays: z.array(z.number().int()),
  timezone: z.string(),
});

export type OnboardingPreviewResponse = z.infer<typeof onboardingPreviewResponseSchema>;
