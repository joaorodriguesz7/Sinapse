import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  SUBJECT_COLOR_PALETTE,
  type OnboardingSubject,
  type StudyObjective,
} from '@sinapse/shared';
import { MagneticButton } from '@sinapse/ui';

interface StepSubjectsProps {
  objective: StudyObjective;
  subjects: OnboardingSubject[];
  onChange: (subjects: OnboardingSubject[]) => void;
}

const PRESET_TEMPLATES: Record<StudyObjective, Array<{ name: string; color: string; weight: number }>> = {
  PUBLIC_EXAM: [
    { name: 'Direito Constitucional', color: '#B8A6FF', weight: 2 },
    { name: 'Direito Administrativo', color: '#7DD3FC', weight: 1.5 },
    { name: 'Língua Portuguesa', color: '#86EFAC', weight: 2 },
    { name: 'Raciocínio Lógico', color: '#FCD34D', weight: 1 },
  ],
  UNIVERSITY: [
    { name: 'Cálculo Diferencial', color: '#B8A6FF', weight: 2 },
    { name: 'Algoritmos e Estruturas', color: '#7DD3FC', weight: 2 },
    { name: 'Arquitetura de Sistemas', color: '#86EFAC', weight: 1.5 },
  ],
  CERTIFICATION: [
    { name: 'Arquitetura Cloud', color: '#B8A6FF', weight: 2 },
    { name: 'Segurança e Identidade', color: '#7DD3FC', weight: 1.5 },
    { name: 'Redes e Observabilidade', color: '#86EFAC', weight: 1.5 },
  ],
  PERSONAL_LEARNING: [
    { name: 'Inglês Avançado', color: '#B8A6FF', weight: 1.5 },
    { name: 'TypeScript & Sistemas', color: '#86EFAC', weight: 2 },
    { name: 'Leitura Analítica', color: '#7DD3FC', weight: 1 },
  ],
  OTHER: [
    { name: 'Disciplina Principal', color: '#B8A6FF', weight: 2 },
    { name: 'Prática & Exercícios', color: '#86EFAC', weight: 1.5 },
  ],
};

export function StepSubjects({ objective, subjects, onChange }: StepSubjectsProps) {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<string>(SUBJECT_COLOR_PALETTE[0]);
  const [newWeight, setNewWeight] = useState(1.5);

  const handleAdd = () => {
    const trimmed = newName.trim();
    if (trimmed.length < 2) return;
    const item: OnboardingSubject = {
      id: `subj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      color: newColor,
      icon: 'book',
      priority: 3,
      weight: newWeight,
    };
    onChange([...subjects, item]);
    setNewName('');
  };

  const handleLoadPreset = () => {
    const preset = PRESET_TEMPLATES[objective].map((item, idx) => ({
      id: `preset-${idx}-${Date.now()}`,
      name: item.name,
      color: item.color,
      icon: 'book',
      priority: idx === 0 ? 5 : 3,
      weight: item.weight,
    }));
    onChange(preset);
  };

  const handleRemove = (id: string) => {
    if (subjects.length <= 1) return;
    onChange(subjects.filter((s) => s.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--sinapse-accent)]">
            Etapa 3 de 5
          </span>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
            Cadastre suas disciplinas
          </h2>
          <p className="mt-1.5 text-sm text-[var(--sinapse-text-secondary)]">
            Adicione as matérias e pesos iniciais para calcularmos sua distribuição semanal.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadPreset}
          className="cursor-pointer rounded-full border border-[var(--sinapse-border-strong)] px-3.5 py-1.5 text-xs font-medium text-[var(--sinapse-accent)] transition-colors hover:bg-[var(--sinapse-accent-soft)]"
        >
          Aplicar sugestões do objetivo
        </button>
      </div>

      {/* Formulário de adição rápida */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
            Nome da disciplina
          </label>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder="Ex.: Direito Tributário"
            className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)] focus:border-[var(--sinapse-accent)] focus:outline-none"
          />
        </div>

        <div className="w-full sm:w-28">
          <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">Peso</label>
          <select
            value={newWeight}
            onChange={(e) => setNewWeight(Number(e.target.value))}
            className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-surface)] px-2.5 py-2 text-sm text-[var(--sinapse-text-primary)]"
          >
            <option value={1}>1.0x</option>
            <option value={1.5}>1.5x</option>
            <option value={2}>2.0x</option>
            <option value={3}>3.0x</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">Cor</label>
          <div className="flex items-center gap-1.5 py-1">
            {SUBJECT_COLOR_PALETTE.slice(0, 5).map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setNewColor(color)}
                aria-label={`Selecionar cor ${color}`}
                className={`h-6 w-6 cursor-pointer rounded-full border-2 transition-transform ${
                  newColor === color ? 'scale-110 border-white' : 'border-transparent'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        <MagneticButton
          type="button"
          size="sm"
          variant="primary"
          onClick={handleAdd}
          disabled={newName.trim().length < 2}
        >
          <Plus className="h-4 w-4" />
          Adicionar
        </MagneticButton>
      </div>

      {/* Lista de disciplinas */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {subjects.map((subj) => (
          <div
            key={subj.id}
            className="flex items-center justify-between rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3.5 py-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: subj.color }}
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[var(--sinapse-text-primary)]">
                  {subj.name}
                </p>
                <p className="text-[11px] font-mono text-[var(--sinapse-text-secondary)]">
                  Peso {subj.weight.toFixed(1)}x
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleRemove(subj.id)}
              disabled={subjects.length <= 1}
              aria-label={`Remover ${subj.name}`}
              className="cursor-pointer rounded-lg p-1.5 text-[var(--sinapse-text-muted)] transition-colors hover:text-rose-400 disabled:opacity-30"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
