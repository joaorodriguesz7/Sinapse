import { z } from 'zod';

export const studyCycleItemSchema = z.object({
  id: z.string(),
  subjectId: z.string(),
  subjectName: z.string(),
  subjectColor: z.string(),
  orderIndex: z.number().int().nonnegative(),
  plannedMinutes: z.number().int().positive(),
  completedCycles: z.number().int().nonnegative(),
  weight: z.number().positive(),
  priority: z.number().int().min(1).max(5),
});

export type StudyCycleItem = z.infer<typeof studyCycleItemSchema>;

export const studyCycleSchema = z.object({
  id: z.string(),
  name: z.string(),
  isActive: z.boolean(),
  weeklyHoursTarget: z.number().positive(),
  currentItemIndex: z.number().int().nonnegative(),
  totalCycleMinutes: z.number().int().nonnegative(),
  items: z.array(studyCycleItemSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type StudyCycle = z.infer<typeof studyCycleSchema>;

export const studyCycleItemInputSchema = z.object({
  subjectId: z.string().min(1, 'Selecione uma disciplina'),
  plannedMinutes: z.number().int().min(15).max(600).optional(),
  weight: z.number().min(0.5).max(10).default(1),
  priority: z.number().int().min(1).max(5).default(3),
});

export type StudyCycleItemInput = z.infer<typeof studyCycleItemInputSchema>;

export const createStudyCycleSchema = z.object({
  name: z.string().min(2, 'Informe o nome do ciclo').max(120),
  weeklyHoursTarget: z.number().min(1).max(168).default(20),
  autoDistribute: z.boolean().default(true),
  items: z.array(studyCycleItemInputSchema).min(1, 'Adicione ao menos uma disciplina ao ciclo'),
});

export type CreateStudyCycleInput = z.infer<typeof createStudyCycleSchema>;

export const updateStudyCycleSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  isActive: z.boolean().optional(),
  weeklyHoursTarget: z.number().min(1).max(168).optional(),
  currentItemIndex: z.number().int().min(0).optional(),
  autoDistribute: z.boolean().optional(),
  items: z.array(studyCycleItemInputSchema).min(1).optional(),
});

export type UpdateStudyCycleInput = z.infer<typeof updateStudyCycleSchema>;

export const advanceStudyCycleSchema = z.object({
  targetIndex: z.number().int().min(0).optional(),
});

export type AdvanceStudyCycleInput = z.infer<typeof advanceStudyCycleSchema>;

/**
 * Distribui a carga horária semanal de um ciclo proporcionalmente ao peso e prioridade
 * de cada disciplina, arredondando para blocos múltiplos de 15 minutos (mínimo 30 min).
 */
export function distributeCycleMinutes(
  items: Array<{ weight: number; priority: number; plannedMinutes?: number }>,
  weeklyHoursTarget: number,
): number[] {
  if (items.length === 0) return [];
  const totalMinutes = Math.max(items.length * 30, Math.round(weeklyHoursTarget * 60));
  const scores = items.map((item) => Math.max(0.2, item.weight) * (0.7 + item.priority * 0.15));
  const totalScore = scores.reduce((acc, s) => acc + s, 0) || 1;

  return scores.map((score) => {
    const raw = (score / totalScore) * totalMinutes;
    const rounded = Math.round(raw / 15) * 15;
    return Math.max(30, Math.min(480, rounded));
  });
}
