import { z } from 'zod';

export const questionFormatSchema = z.enum(['MULTIPLE_CHOICE', 'TRUE_FALSE']);
export type QuestionFormat = z.infer<typeof questionFormatSchema>;

export const questionLogItemSchema = z.object({
  id: z.string(),
  subjectId: z.string(),
  subjectName: z.string(),
  subjectColor: z.string(),
  topicId: z.string().nullable(),
  topicTitle: z.string().nullable(),
  examBoard: z.string().nullable(),
  format: questionFormatSchema,
  totalQuestions: z.number().int().positive(),
  correctCount: z.number().int().nonnegative(),
  wrongCount: z.number().int().nonnegative(),
  blankCount: z.number().int().nonnegative(),
  penaltyPerWrong: z.number().nonnegative(),
  netScore: z.number(),
  accuracyPct: z.number().nonnegative(),
  durationSeconds: z.number().int().nonnegative(),
  solvedAt: z.string(),
  notes: z.string().nullable(),
});

export type QuestionLogItem = z.infer<typeof questionLogItemSchema>;

export const createQuestionLogSchema = z
  .object({
    subjectId: z.string().min(1, 'Selecione uma disciplina'),
    topicId: z.string().nullable().optional().default(null),
    examBoard: z.string().max(80).nullable().optional().default(null),
    format: questionFormatSchema.default('MULTIPLE_CHOICE'),
    totalQuestions: z.number().int().min(1, 'Mínimo de 1 questão').max(1000),
    correctCount: z.number().int().min(0),
    wrongCount: z.number().int().min(0),
    blankCount: z.number().int().min(0).default(0),
    penaltyPerWrong: z.number().min(0).max(2).default(0),
    durationMinutes: z.number().int().min(0).max(720).default(0),
    solvedAt: z.string().datetime().optional(),
    notes: z.string().max(2000).nullable().optional().default(null),
  })
  .refine(
    (data) => data.correctCount + data.wrongCount + data.blankCount === data.totalQuestions,
    {
      message: 'A soma de acertos, erros e em branco deve ser igual ao total de questões',
      path: ['totalQuestions'],
    },
  );

export type CreateQuestionLogInput = z.infer<typeof createQuestionLogSchema>;

export const questionSummarySchema = z.object({
  totalLogs: z.number().int().nonnegative(),
  totalQuestions: z.number().int().nonnegative(),
  totalCorrect: z.number().int().nonnegative(),
  totalWrong: z.number().int().nonnegative(),
  totalBlank: z.number().int().nonnegative(),
  overallAccuracyPct: z.number().nonnegative(),
  totalNetScore: z.number(),
  byBoard: z.array(
    z.object({
      examBoard: z.string(),
      totalQuestions: z.number().int().nonnegative(),
      correctCount: z.number().int().nonnegative(),
      accuracyPct: z.number().nonnegative(),
    }),
  ),
  bySubject: z.array(
    z.object({
      subjectId: z.string(),
      subjectName: z.string(),
      subjectColor: z.string(),
      totalQuestions: z.number().int().nonnegative(),
      correctCount: z.number().int().nonnegative(),
      accuracyPct: z.number().nonnegative(),
      netScore: z.number(),
    }),
  ),
});

export type QuestionSummary = z.infer<typeof questionSummarySchema>;

export const mistakeNoteItemSchema = z.object({
  id: z.string(),
  subjectId: z.string(),
  subjectName: z.string(),
  subjectColor: z.string(),
  topicId: z.string().nullable(),
  topicTitle: z.string().nullable(),
  questionLogId: z.string().nullable(),
  title: z.string(),
  errorReason: z.string(),
  correction: z.string(),
  isResolved: z.boolean(),
  resolvedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type MistakeNoteItem = z.infer<typeof mistakeNoteItemSchema>;

export const createMistakeNoteSchema = z.object({
  subjectId: z.string().min(1, 'Selecione uma disciplina'),
  topicId: z.string().nullable().optional().default(null),
  questionLogId: z.string().nullable().optional().default(null),
  title: z.string().min(2, 'Informe o título do erro').max(140),
  errorReason: z.string().min(3, 'Descreva a causa do erro').max(2000),
  correction: z.string().min(3, 'Descreva a correção ou regra correta').max(2000),
});

export type CreateMistakeNoteInput = z.infer<typeof createMistakeNoteSchema>;

export const updateMistakeNoteSchema = z.object({
  title: z.string().min(2).max(140).optional(),
  errorReason: z.string().min(3).max(2000).optional(),
  correction: z.string().min(3).max(2000).optional(),
  isResolved: z.boolean().optional(),
});

export type UpdateMistakeNoteInput = z.infer<typeof updateMistakeNoteSchema>;

export function computeQuestionNetScore(
  correctCount: number,
  wrongCount: number,
  penaltyPerWrong: number,
): number {
  return Number((correctCount - wrongCount * penaltyPerWrong).toFixed(2));
}
