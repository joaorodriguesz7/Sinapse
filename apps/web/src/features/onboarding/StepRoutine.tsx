import type { GlassQualityMode, ThemeMode } from '@/contexts/ThemeContext';

interface StepRoutineProps {
  preferredPeriod: 'MORNING' | 'AFTERNOON' | 'NIGHT' | 'FLEXIBLE';
  timerMode: 'STOPWATCH' | 'POMODORO';
  pomodoroFocusMinutes: number;
  theme: ThemeMode;
  glassQuality: GlassQualityMode;
  timezone: string;
  onChange: (next: {
    preferredPeriod: 'MORNING' | 'AFTERNOON' | 'NIGHT' | 'FLEXIBLE';
    timerMode: 'STOPWATCH' | 'POMODORO';
    pomodoroFocusMinutes: number;
    theme: ThemeMode;
    glassQuality: GlassQualityMode;
    timezone: string;
  }) => void;
}

export function StepRoutine({
  preferredPeriod,
  timerMode,
  pomodoroFocusMinutes,
  theme,
  glassQuality,
  timezone,
  onChange,
}: StepRoutineProps) {
  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--sinapse-accent)]">
          Etapa 5 de 5
        </span>
        <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
          Configure sua rotina e preferências
        </h2>
        <p className="mt-1.5 text-sm text-[var(--sinapse-text-secondary)]">
          Ajuste seu turno de pico cognitivo, modo de cronômetro e aparência Liquid Glass.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-xs font-medium text-[var(--sinapse-text-secondary)]">
            Melhor turno de concentração
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'MORNING', label: 'Manhã' },
              { id: 'AFTERNOON', label: 'Tarde' },
              { id: 'NIGHT', label: 'Noite' },
              { id: 'FLEXIBLE', label: 'Flexível' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onChange({
                    preferredPeriod: item.id as StepRoutineProps['preferredPeriod'],
                    timerMode,
                    pomodoroFocusMinutes,
                    theme,
                    glassQuality,
                    timezone,
                  })
                }
                className={`cursor-pointer rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                  preferredPeriod === item.id
                    ? 'border-[var(--sinapse-accent)] bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-text-primary)]'
                    : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] text-[var(--sinapse-text-secondary)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-[var(--sinapse-text-secondary)]">
            Modo padrão do cronômetro
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'POMODORO', label: 'Pomodoro' },
              { id: 'STOPWATCH', label: 'Cronômetro livre' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onChange({
                    preferredPeriod,
                    timerMode: item.id as StepRoutineProps['timerMode'],
                    pomodoroFocusMinutes,
                    theme,
                    glassQuality,
                    timezone,
                  })
                }
                className={`cursor-pointer rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                  timerMode === item.id
                    ? 'border-[var(--sinapse-accent)] bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-text-primary)]'
                    : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] text-[var(--sinapse-text-secondary)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {timerMode === 'POMODORO' ? (
            <div className="mt-2.5 flex items-center justify-between rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-xs">
              <span className="text-[var(--sinapse-text-secondary)]">Bloco de foco:</span>
              <div className="flex gap-1.5">
                {[25, 45, 50, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() =>
                      onChange({
                        preferredPeriod,
                        timerMode,
                        pomodoroFocusMinutes: m,
                        theme,
                        glassQuality,
                        timezone,
                      })
                    }
                    className={`cursor-pointer rounded-md px-2 py-0.5 font-mono ${
                      pomodoroFocusMinutes === m
                        ? 'bg-[var(--sinapse-accent)] text-[#09090B] font-semibold'
                        : 'text-[var(--sinapse-text-secondary)]'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-xs font-medium text-[var(--sinapse-text-secondary)]">
            Tema inicial
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'dark', label: 'Escuro (#09090B)' },
                { id: 'light', label: 'Claro editorial' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onChange({
                    preferredPeriod,
                    timerMode,
                    pomodoroFocusMinutes,
                    theme: opt.id,
                    glassQuality,
                    timezone,
                  })
                }
                className={`cursor-pointer rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                  theme === opt.id
                    ? 'border-[var(--sinapse-accent)] bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-text-primary)]'
                    : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] text-[var(--sinapse-text-secondary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-[var(--sinapse-text-secondary)]">
            Efeitos ópticos Liquid Glass
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'high', label: 'Alta fidelidade' },
                { id: 'low', label: 'Modo leve' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onChange({
                    preferredPeriod,
                    timerMode,
                    pomodoroFocusMinutes,
                    theme,
                    glassQuality: opt.id,
                    timezone,
                  })
                }
                className={`cursor-pointer rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                  glassQuality === opt.id
                    ? 'border-[var(--sinapse-accent)] bg-[var(--sinapse-accent-soft)] text-[var(--sinapse-text-primary)]'
                    : 'border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] text-[var(--sinapse-text-secondary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3.5 py-2.5 text-xs text-[var(--sinapse-text-secondary)]">
        Revisões espaçadas padrão: <strong className="text-[var(--sinapse-text-primary)]">24h · 7d · 15d · 30d · 60d</strong> · Fuso:{' '}
        <span className="font-mono text-[var(--sinapse-text-primary)]">{timezone}</span>
      </div>
    </div>
  );
}
