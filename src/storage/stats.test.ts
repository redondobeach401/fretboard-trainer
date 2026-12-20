import { describe, expect, it } from 'vitest';
import { formatDuration, summarizeSessions } from './stats';

describe('summarizeSessions', () => {
  it('suma sesiones, tiempo y ejercicios', () => {
    const s = (durationSec: number, exercises: number) => ({ startedAt: 0, durationSec, exercises, bpm: 100 });
    expect(summarizeSessions([s(60, 2), s(30, 5)])).toEqual({ count: 2, totalSec: 90, totalExercises: 7 });
    expect(summarizeSessions([])).toEqual({ count: 0, totalSec: 0, totalExercises: 0 });
  });
});

describe('formatDuration', () => {
  it('formatea segundos, minutos y horas', () => {
    expect(formatDuration(40)).toBe('40 s');
    expect(formatDuration(125)).toBe('2 min 05 s');
    expect(formatDuration(3725)).toBe('1 h 02 min');
    expect(formatDuration(-3)).toBe('0 s');
  });
});
