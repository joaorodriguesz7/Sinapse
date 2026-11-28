/**
 * Contrato arquitetural para futura expansão com Assistente Inteligente de Estudos (Seção 20).
 * Nenhuma integração paga ou resposta fictícia de IA é executada na Fase 1.
 */
export interface StudyPerformanceSnapshot {
  userId: string;
  periodDays: number;
  totalNetMinutes: number;
  accuracyPercent: number;
  subjectBreakdown: Array<{
    subjectId: string;
    subjectName: string;
    netMinutes: number;
    accuracyPercent: number;
    pendingReviews: number;
  }>;
}

export interface StudyRecommendation {
  prioritySubjects: Array<{ subjectId: string; reason: string }>;
  suggestedCycleAdjustments: string[];
  reviewFocusTopics: string[];
}

export interface ParsedSyllabusDraft {
  sourceTitle: string;
  subjects: Array<{
    name: string;
    topics: string[];
  }>;
}

export interface StudyAssistantPort {
  analyzePerformance(snapshot: StudyPerformanceSnapshot): Promise<StudyRecommendation>;
  parseSyllabusPdf(buffer: Uint8Array, filename: string): Promise<ParsedSyllabusDraft>;
  generateFlashcards(topicTitle: string, sourceNotes: string): Promise<Array<{ front: string; back: string }>>;
  buildWeeklyReport(snapshot: StudyPerformanceSnapshot): Promise<{ summaryMarkdown: string }>;
}
