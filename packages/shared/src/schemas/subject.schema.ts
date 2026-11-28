import { z } from 'zod';

export const topicItemSchema = z.object({
  id: z.string(),
  subjectId: z.string(),
  parentTopicId: z.string().nullable(),
  title: z.string(),
  orderIndex: z.number().int(),
  isCompleted: z.boolean(),
  completedAt: z.string().nullable(),
});

export type TopicItem = z.infer<typeof topicItemSchema>;

export const subjectSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
  icon: z.string(),
  priority: z.number().int().min(1).max(5),
  weight: z.number().min(0.5).max(5),
  isArchived: z.boolean(),
  netHours: z.number(),
  questionsSolved: z.number().int(),
  accuracyPercent: z.number(),
  completionPercent: z.number(),
  topicsCount: z.number().int(),
  completedTopicsCount: z.number().int(),
  topics: z.array(topicItemSchema),
});

export type SubjectSummary = z.infer<typeof subjectSummarySchema>;

export const createSubjectInputSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome da disciplina').max(80),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Cor hexadecimal inválida').default('#B8A6FF'),
  icon: z.string().min(1).max(32).default('book'),
  priority: z.number().int().min(1).max(5).default(3),
  weight: z.number().min(0.5).max(5).default(1),
});

export type CreateSubjectInput = z.infer<typeof createSubjectInputSchema>;

export const updateSubjectInputSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  icon: z.string().min(1).max(32).optional(),
  priority: z.number().int().min(1).max(5).optional(),
  weight: z.number().min(0.5).max(5).optional(),
  isArchived: z.boolean().optional(),
});

export type UpdateSubjectInput = z.infer<typeof updateSubjectInputSchema>;

export const createTopicInputSchema = z.object({
  title: z.string().trim().min(2, 'Informe o nome do assunto').max(140),
  parentTopicId: z.string().nullable().optional().default(null),
  orderIndex: z.number().int().min(0).optional(),
});

export type CreateTopicInput = z.infer<typeof createTopicInputSchema>;

export const updateTopicInputSchema = z.object({
  title: z.string().trim().min(2).max(140).optional(),
  isCompleted: z.boolean().optional(),
  orderIndex: z.number().int().min(0).optional(),
});

export type UpdateTopicInput = z.infer<typeof updateTopicInputSchema>;

export const csvImportInputSchema = z.object({
  csvText: z.string().trim().min(3, 'Cole ou envie o conteúdo CSV').max(200_000),
});

export const csvImportResultSchema = z.object({
  subjectsCreated: z.number().int(),
  subjectsReused: z.number().int(),
  topicsCreated: z.number().int(),
  warnings: z.array(z.string()),
});

export type CsvImportResult = z.infer<typeof csvImportResultSchema>;
