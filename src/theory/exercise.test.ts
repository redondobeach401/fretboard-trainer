import { describe, expect, it } from 'vitest';
import { nextExercise } from './exercise';

const options = { roots: ['C', 'D'], scales: ['major', 'blues'] as const };

describe('nextExercise', () => {
  it('elige según el generador aleatorio', () => {
    expect(nextExercise(() => 0, options)).toEqual({ root: 'C', scaleId: 'major' });
    expect(nextExercise(() => 0.999, options)).toEqual({ root: 'D', scaleId: 'blues' });
  });

  it('nunca repite el ejercicio anterior', () => {
    const previous = { root: 'C', scaleId: 'major' } as const;
    for (const r of [0, 0.3, 0.6, 0.999]) {
      expect(nextExercise(() => r, options, previous)).not.toEqual(previous);
    }
  });

  it('con una sola combinación la devuelve aunque se repita', () => {
    const single = { roots: ['A'], scales: ['blues'] as const };
    expect(nextExercise(() => 0.5, single, { root: 'A', scaleId: 'blues' })).toEqual({
      root: 'A',
      scaleId: 'blues',
    });
  });

  it('devuelve null sin opciones', () => {
    expect(nextExercise(() => 0.5, { roots: [], scales: ['major'] })).toBeNull();
    expect(nextExercise(() => 0.5, { roots: ['C'], scales: [] })).toBeNull();
  });

  it('tolera un rng que devuelve 1', () => {
    expect(nextExercise(() => 1, options)).toEqual({ root: 'D', scaleId: 'blues' });
  });
});
