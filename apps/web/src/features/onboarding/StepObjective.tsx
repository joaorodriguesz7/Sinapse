import { motion } from 'motion/react';
import { Award, BookOpen, Compass, GraduationCap, Landmark } from 'lucide-react';
import { studyObjectiveLabels, type StudyObjective } from '@sinapse/shared';

interface StepObjectiveProps {
  studentName: string;
  onStudentNameChange: (name: string) => void;
  value: StudyObjective;
  onChange: (objective: StudyObjective) => void;
}

const OBJECTIVE_ICONS: Record<StudyObjective, typeof Landmark> = {
  PUBLIC_EXAM: Landmark,
  UNIVERSITY: GraduationCap,
  CERTIFICATION: Award,
  PERSONAL_LEARNING: BookOpen,
  OTHER: Compass,
};

const OBJECTIVE_ORDER: StudyObjective[] = [
  'PUBLIC_EXAM',
  'UNIVERSITY',
  'CERTIFICATION',
  'PERSONAL_LEARNING',
  'OTHER',
];

export function StepObjective({
  studentName,
  onStudentNameChange,
  value,
  onChange,
}: StepObjectiveProps) {
  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--sinapse-accent)]">
          Etapa 1 de 5
        </span>
        <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
          Qual é o seu objetivo?
        </h2>
        <p className="mt-1.5 text-sm text-[var(--sinapse-text-secondary)]">
          Personalizamos sua estrutura de metas, revisões e sugestões iniciais de disciplinas.
        </p>
      </div>

      <div>
        <label
          htmlFor="student-name-input"
          className="mb-1.5 block text-xs font-medium text-[var(--sinapse-text-secondary)]"
        >
          Como prefere ser chamado no workspace?
        </label>
        <input
          id="student-name-input"
          value={studentName}
          onChange={(e) => onStudentNameChange(e.target.value)}
          placeholder="Seu nome"
          className="w-full max-w-sm rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--sinapse-text-primary)] focus:border-[var(--sinapse-accent)] focus:outline-none"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {OBJECTIVE_ORDER.map((key) => {
          const Icon = OBJECTIVE_ICONS[key];
          const info = studyObjectiveLabels[key];
          const selected = value === key;

          return (
            <motion.button
              key={key}
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={() => onChange(key)}
              className={`group flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                selected
                  ? 'border-[var(--sinapse-accent)] bg-[var(--sinapse-accent-soft)] shadow-[0_0_0_1px_rgba(184,166,255,0.28)]'
                  : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] hover:border-[var(--sinapse-border-strong)] hover:bg-[var(--sinapse-bg-surface)]'
              } ${key === 'OTHER' ? 'sm:col-span-2' : ''}`}
            >
              <span
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  selected
                    ? 'border-[var(--sinapse-accent)]/40 bg-[var(--sinapse-accent)] text-[#09090B]'
                    : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] text-[var(--sinapse-accent)]'
                }`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[var(--sinapse-text-primary)]">
                  {info.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--sinapse-text-secondary)]">
                  {info.subtitle}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
