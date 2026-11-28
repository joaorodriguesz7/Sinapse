import { CalendarClock } from 'lucide-react';
import { computeDaysUntil } from '@sinapse/shared';

interface StepExamDateProps {
  hasExamDate: boolean;
  examTitle: string;
  institution: string;
  examDateIso: string | null;
  onChange: (next: {
    hasExamDate: boolean;
    examTitle: string;
    institution: string;
    examDateIso: string | null;
  }) => void;
}

export function StepExamDate({
  hasExamDate,
  examTitle,
  institution,
  examDateIso,
  onChange,
}: StepExamDateProps) {
  const daysRemaining = hasExamDate ? computeDaysUntil(examDateIso) : null;

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--sinapse-accent)]">
          Etapa 4 de 5
        </span>
        <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
          Data da sua prova ou objetivo
        </h2>
        <p className="mt-1.5 text-sm text-[var(--sinapse-text-secondary)]">
          Caso já exista um marco definido, ativamos a contagem regressiva e projeção de horas no
          Dashboard.
        </p>
      </div>

      <div className="flex gap-3">
        {[
          { label: 'Tenho uma data definida', value: true },
          { label: 'Ainda sem data fixa', value: false },
        ].map((opt) => (
          <button
            key={String(opt.value)}
            type="button"
            onClick={() =>
              onChange({
                hasExamDate: opt.value,
                examTitle,
                institution,
                examDateIso: opt.value
                  ? examDateIso ?? new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10)
                  : null,
              })
            }
            className={`cursor-pointer rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors ${
              hasExamDate === opt.value
                ? 'border-[var(--sinapse-accent)] bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-text-primary)]'
                : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] text-[var(--sinapse-text-secondary)]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {hasExamDate ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[var(--sinapse-text-secondary)]">
              Nome da prova, concurso ou meta
            </label>
            <input
              value={examTitle}
              onChange={(e) =>
                onChange({ hasExamDate, examTitle: e.target.value, institution, examDateIso })
              }
              placeholder="Ex.: Analista Judiciário · TRF"
              className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--sinapse-text-primary)] focus:border-[var(--sinapse-accent)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--sinapse-text-secondary)]">
              Banca / Instituição (opcional)
            </label>
            <input
              value={institution}
              onChange={(e) =>
                onChange({ hasExamDate, examTitle, institution: e.target.value, examDateIso })
              }
              placeholder="Ex.: FGV, Cebraspe, USP"
              className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--sinapse-text-primary)] focus:border-[var(--sinapse-accent)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--sinapse-text-secondary)]">
              Data prevista
            </label>
            <input
              type="date"
              value={examDateIso ? examDateIso.slice(0, 10) : ''}
              onChange={(e) =>
                onChange({
                  hasExamDate,
                  examTitle,
                  institution,
                  examDateIso: e.target.value || null,
                })
              }
              className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--sinapse-text-primary)] focus:border-[var(--sinapse-accent)] focus:outline-none"
            />
          </div>

          {daysRemaining !== null ? (
            <div className="sm:col-span-2 flex items-center gap-3 rounded-2xl border border-[var(--sinapse-accent)]/25 bg-[var(--sinapse-accent-soft)] px-4 py-3 text-sm">
              <CalendarClock className="h-5 w-5 text-[var(--sinapse-accent)]" />
              <span>
                Contagem regressiva ativada:{' '}
                <strong className="font-mono text-[var(--sinapse-text-primary)]">
                  {daysRemaining} dias
                </strong>{' '}
                até a data informada.
              </span>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] p-5 text-sm text-[var(--sinapse-text-secondary)]">
          Sem problemas — você poderá registrar uma prova ou marco a qualquer momento no módulo de
          Calendário ou Configurações.
        </div>
      )}
    </div>
  );
}
