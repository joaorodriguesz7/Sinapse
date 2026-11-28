import type { StudyObjective } from '@sinapse/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';

const OBJECTIVE_LABELS: Record<StudyObjective, string> = {
  PUBLIC_EXAM: 'Concurso público',
  UNIVERSITY: 'Universidade',
  CERTIFICATION: 'Certificação',
  PERSONAL_LEARNING: 'Aprendizado pessoal',
  OTHER: 'Estudos gerais',
};

export interface StudyProfileContext {
  objective: StudyObjective;
  objectiveLabel: string;
  isExamFocused: boolean;
  contentLabel: string;
}

/**
 * Adapta nomenclatura e recursos opcionais conforme o objetivo do estudante,
 * mantendo a estrutura visual única sem sobrecarregar perfis não voltados a provas.
 */
export function useStudyProfile(): StudyProfileContext {
  const { user } = useAuth();
  const { profile } = useWorkspace();

  const objective: StudyObjective =
    user?.preferences.objective ?? profile?.payload.objective ?? 'PUBLIC_EXAM';

  const isExamFocused = objective === 'PUBLIC_EXAM' || objective === 'CERTIFICATION';

  return {
    objective,
    objectiveLabel: OBJECTIVE_LABELS[objective],
    isExamFocused,
    contentLabel: objective === 'PUBLIC_EXAM' ? 'Edital' : 'Conteúdo',
  };
}
