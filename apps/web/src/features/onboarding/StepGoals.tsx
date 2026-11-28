import { WEEKDAY_LABELS_PT } from '@sinapse/shared';
import { SurfaceCard } from '@sinapse/ui';

interface StepGoalsProps {
  dailyHoursTarget: number;
  weeklyHoursTarget: number;
  availableWeekdays: number[];
  onChange: (next: {
    dailyHoursTarget: number;
    weeklyHoursTarget: number;
    availableWeekdays: number[];
  }) => void;
}

export function StepGoals({
  dailyHoursTarget,
  weeklyHoursTarget,
  availableWeekdays,
  onChange,
}: StepGoalsProps) {
  const toggleWeekday = (day: number) => {
    const exists = availableWeekdays.includes(day);
    if (exists && availableWeekdays.length === 1) return;
    const nextDays = exists
      ? availableWeekdays.filter((d) => d !== day)
      : [...availableWeekdays, day].sort((a, b) => a - b);

    onChange({
      dailyHoursTarget,
      weeklyHoursTarget: Number((dailyHoursTarget * nextDays.length).toFixed(1)),
      availableWeekdays: nextDays,
    });
  };

  const handleDailyChange = (val: number) => {
    const suggestedWeekly = Number((val * availableWeekdays.length).toFixed(1));
    onChange({
      dailyHoursTarget: val,
      weeklyHoursTarget: suggestedWeekly,
      availableWeekdays,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--sinapse-accent)]">
          Etapa 2 de 5
        </span>
        <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
          Defina sua meta de estudos
        </h2>
        <p className="mt-1.5 text-sm text-[var(--sinapse-text-secondary)]">
          Equilibre consistência diária com sua disponibilidade real na semana.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SurfaceCard padding="md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--sinapse-text-secondary)]">
              Meta diária (horas líquidas)
            </span>
            <span className="font-mono text-lg font-semibold text-[var(--sinapse-accent)]">
              {dailyHoursTarget.toFixed(1).replace('.', ',')}h / dia
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={10}
            step={0.5}
            value={dailyHoursTarget}
            onChange={(e) => handleDailyChange(Number(e.target.value))}
            aria-label="Horas diárias"
            className="mt-4 w-full accent-[#B8A6FF]"
          />
          <div className="mt-1.5 flex justify-between text-[11px] text-[var(--sinapse-text-muted)]">
            <span>0,5h</span>
            <span>5h</span>
            <span>10h</span>
          </div>
        </SurfaceCard>

        <SurfaceCard padding="md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--sinapse-text-secondary)]">
              Meta semanal consolidada
            </span>
            <span className="font-mono text-lg font-semibold text-[var(--sinapse-success)]">
              {weeklyHoursTarget.toFixed(1).replace('.', ',')}h / sem
            </span>
          </div>
          <input
            type="range"
            min={2}
            max={60}
            step={0.5}
            value={weeklyHoursTarget}
            onChange={(e) =>
              onChange({
                dailyHoursTarget,
                weeklyHoursTarget: Number(e.target.value),
                availableWeekdays,
              })
            }
            aria-label="Horas semanais"
            className="mt-4 w-full accent-[#86EFAC]"
          />
          <div className="mt-1.5 flex justify-between text-[11px] text-[var(--sinapse-text-muted)]">
            <span>2h</span>
            <span>30h</span>
            <span>60h</span>
          </div>
        </SurfaceCard>
      </div>

      <div>
        <label className="mb-2.5 block text-xs font-medium text-[var(--sinapse-text-secondary)]">
          Dias disponíveis para estudo ({availableWeekdays.length} dias/semana)
        </label>
        <div className="grid grid-cols-7 gap-2">
          {WEEKDAY_LABELS_PT.map((day) => {
            const active = availableWeekdays.includes(day.value);
            return (
              <button
                key={day.value}
                type="button"
                onClick={() => toggleWeekday(day.value)}
                aria-pressed={active}
                className={`cursor-pointer rounded-xl border py-3 text-center text-xs font-semibold transition-all ${
                  active
                    ? 'border-[var(--sinapse-accent)] bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-text-primary)]'
                    : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] text-[var(--sinapse-text-secondary)] hover:border-[var(--sinapse-border-strong)]'
                }`}
              >
                {day.short}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)]/70 px-4 py-3 text-xs text-[var(--sinapse-text-secondary)]">
        Projeção mensal estimada:{' '}
        <strong className="font-mono text-[var(--sinapse-text-primary)]">
          {(weeklyHoursTarget * 4.2).toFixed(0)} horas líquidas/mês
        </strong>
        .
      </div>
    </div>
  );
}
