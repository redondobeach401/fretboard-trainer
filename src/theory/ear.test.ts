import { describe, expect, it } from 'vitest';
import {
  EAR_CHORDS,
  EAR_INTERVALS,
  accuracy,
  earStatKey,
  generateEarQuestion,
  isCorrect,
  recordAnswer,
} from './ear';

describe('catálogos', () => {
  it('los intervalos cubren 1–12 semitonos sin huecos', () => {
    expect(EAR_INTERVALS.map((i) => i.semitones[1])).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
  it('los ids son únicos y los acordes empiezan en 0', () => {
    for (const items of [EAR_INTERVALS, EAR_CHORDS]) {
      expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
      expect(items.every((i) => i.semitones[0] === 0)).toBe(true);
    }
  });
});

describe('generateEarQuestion', () => {
  it('intervalo ascendente de la pool pedida', () => {
    const q = generateEarQuestion(() => 0, { kind: 'interval', pool: ['P5'], lowestMidi: 50, highestMidi: 60 });
    expect(q).toEqual({
      kind: 'interval', answerId: 'P5', notes: [50, 57], simultaneous: false, direction: 'ascending',
    });
  });

  it('descendente invierte el orden y armónico suena junto', () => {
    const base = { kind: 'interval', pool: ['M3'], lowestMidi: 60, highestMidi: 60 } as const;
    expect(generateEarQuestion(() => 0, { ...base, direction: 'descending' })?.notes).toEqual([64, 60]);
    const h = generateEarQuestion(() => 0, { ...base, direction: 'harmonic' });
    expect(h?.simultaneous).toBe(true);
    expect(h?.notes).toEqual([60, 64]);
  });

  it('los acordes suenan juntos', () => {
    const q = generateEarQuestion(() => 0, { kind: 'chord', pool: ['dom7'], lowestMidi: 48, highestMidi: 48 });
    expect(q?.notes).toEqual([48, 52, 55, 58]);
    expect(q?.simultaneous).toBe(true);
    expect(q?.direction).toBeNull();
  });

  it('la nota grave respeta el rango, también con rng = 1', () => {
    for (const r of [0, 0.5, 0.999999, 1]) {
      const q = generateEarQuestion(() => r, { kind: 'interval', lowestMidi: 48, highestMidi: 55 });
      const lowest = Math.min(...(q?.notes ?? []));
      expect(lowest).toBeGreaterThanOrEqual(48);
      expect(lowest).toBeLessThanOrEqual(55);
    }
  });

  it('pool vacía usa todos; pool desconocida da null', () => {
    expect(generateEarQuestion(() => 0.99, { kind: 'chord', pool: [] })?.answerId).toBe('m7b5');
    expect(generateEarQuestion(() => 0, { kind: 'chord', pool: ['nope'] })).toBeNull();
  });
});

describe('estadísticas', () => {
  const q = generateEarQuestion(() => 0, { kind: 'interval', pool: ['m3'] })!;

  it('comprueba respuestas', () => {
    expect(isCorrect(q, 'm3')).toBe(true);
    expect(isCorrect(q, 'M3')).toBe(false);
  });

  it('acumula aciertos y totales sin mutar', () => {
    const s0 = {};
    const s1 = recordAnswer(s0, q, 'm3');
    const s2 = recordAnswer(s1, q, 'M3');
    expect(s0).toEqual({});
    expect(s2[earStatKey('interval', 'm3')]).toEqual({ correct: 1, total: 2 });
  });

  it('accuracy', () => {
    expect(accuracy({ correct: 1, total: 4 })).toBe(0.25);
    expect(accuracy({ correct: 0, total: 0 })).toBeNull();
  });
});
