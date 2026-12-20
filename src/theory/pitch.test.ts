import { describe, expect, it } from 'vitest';
import { frequencyToMidi, frequencyToNote, isInTune, nearestString } from './pitch';
import { DROP_D_TUNING, STANDARD_TUNING } from './tunings';

describe('frequencyToNote', () => {
  it('A4 = 440 Hz exacta', () => {
    expect(frequencyToNote(440)).toEqual({ midi: 69, name: 'A4', cents: 0 });
    expect(frequencyToMidi(880)).toBeCloseTo(81, 10);
  });

  it('cuerda E2 (82,41 Hz)', () => {
    const m = frequencyToNote(82.41);
    expect(m?.name).toBe('E2');
    expect(Math.abs(m?.cents ?? 99)).toBeLessThan(1);
  });

  it('calcula desviaciones en cents con signo', () => {
    const sharp = frequencyToNote(440 * 2 ** (20 / 1200));
    const flat = frequencyToNote(440 * 2 ** (-30 / 1200));
    expect(sharp?.cents).toBeCloseTo(20, 6);
    expect(flat?.cents).toBeCloseTo(-30, 6);
    expect(flat?.name).toBe('A4');
  });

  it('respeta un La de referencia distinto', () => {
    expect(frequencyToNote(432, 432)?.cents).toBeCloseTo(0, 10);
  });

  it('rechaza entradas inválidas', () => {
    for (const f of [0, -5, NaN, Infinity]) expect(frequencyToNote(f)).toBeNull();
  });
});

describe('nearestString', () => {
  it('encuentra la cuerda más cercana en afinación estándar', () => {
    const m = nearestString(STANDARD_TUNING, 112);
    expect(m?.index).toBe(1);
    expect(m?.targetName).toBe('A2');
    expect(m?.cents).toBeGreaterThan(0);
  });

  it('distingue la afinación (Drop D tiene D2 en la 6ª)', () => {
    expect(nearestString(DROP_D_TUNING, 73.5)?.targetName).toBe('D2');
    expect(nearestString(STANDARD_TUNING, 73.5)?.targetName).toBe('E2');
  });

  it('da null con entrada inválida', () => {
    expect(nearestString(STANDARD_TUNING, 0)).toBeNull();
    expect(nearestString({ id: 'x', name: 'x', strings: [] }, 100)).toBeNull();
  });
});

describe('isInTune', () => {
  it('usa una tolerancia en cents', () => {
    expect(isInTune(4)).toBe(true);
    expect(isInTune(-5)).toBe(true);
    expect(isInTune(6)).toBe(false);
    expect(isInTune(10, 10)).toBe(true);
  });
});
