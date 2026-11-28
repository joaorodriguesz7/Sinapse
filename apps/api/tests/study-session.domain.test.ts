import { describe, expect, it } from 'vitest';
import { calculateSessionNetSeconds } from '../src/domain/study-session.domain.js';

describe('calculateSessionNetSeconds', () => {
  it('retorna duração integral quando não há pausas', () => {
    const start = 1_700_000_000_000;
    const now = start + 1_500_000; // 25 minutos
    expect(calculateSessionNetSeconds({ startedAtMs: start, pauses: [], activePauseStartedAtMs: null }, now)).toBe(1500);
  });

  it('subtrai múltiplas pausas concluídas e ignora pausa em andamento', () => {
    const start = 1_000_000;
    const pauses = [
      { pausedAtMs: 1_060_000, resumedAtMs: 1_090_000 }, // 30s pausados
      { pausedAtMs: 1_120_000, resumedAtMs: 1_150_000 }, // 30s pausados
    ];
    // Pausa ativa iniciada em 1_210_000; mesmo que now seja 1_300_000, só conta até 1_210_000 (210s - 60s = 150s)
    const net = calculateSessionNetSeconds(
      {
        startedAtMs: start,
        pauses,
        activePauseStartedAtMs: 1_210_000,
      },
      1_300_000,
    );
    expect(net).toBe(150);
  });

  it('nunca retorna valores negativos se timestamps forem inconsistentes', () => {
    expect(
      calculateSessionNetSeconds({ startedAtMs: 5_000_000, pauses: [], activePauseStartedAtMs: null }, 4_000_000),
    ).toBe(0);
  });
});
