import { z } from 'zod';
import {
  glassQualitySchema,
  preferredPeriodSchema,
  studyObjectiveSchema,
  themePreferenceSchema,
  timerModePreferenceSchema,
} from './onboarding.schema.js';

export const registerInputSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome (mínimo 2 caracteres)').max(80),
  email: z.string().trim().email('E-mail inválido').max(160),
  password: z
    .string()
    .min(8, 'A senha deve ter ao menos 8 caracteres')
    .max(128, 'A senha é muito longa'),
});

export type RegisterInput = z.infer<typeof registerInputSchema>;

export const loginInputSchema = z.object({
  email: z.string().trim().email('E-mail inválido'),
  password: z.string().min(1, 'Informe sua senha'),
});

export type LoginInput = z.infer<typeof loginInputSchema>;

export const userPreferencesViewSchema = z.object({
  objective: studyObjectiveSchema,
  theme: themePreferenceSchema,
  glassQuality: glassQualitySchema,
  reducedMotion: z.boolean(),
  timezone: z.string(),
  dailyHoursTarget: z.number(),
  weeklyHoursTarget: z.number(),
  availableWeekdays: z.array(z.number().int()),
  preferredPeriod: preferredPeriodSchema,
  timerMode: timerModePreferenceSchema,
  pomodoroFocusMinutes: z.number().int(),
  pomodoroBreakMinutes: z.number().int(),
  reviewIntervalsDays: z.array(z.number().int()),
});

export const authUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
  onboardingCompletedAt: z.string().nullable(),
  createdAt: z.string(),
  preferences: userPreferencesViewSchema,
});

export type AuthUser = z.infer<typeof authUserSchema>;

export const authResponseSchema = z.object({
  user: authUserSchema,
});

export type AuthResponse = z.infer<typeof authResponseSchema>;
