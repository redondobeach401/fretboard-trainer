/**
 * Random scale exercises. Pure: the random source is injected so results
 * are reproducible in tests.
 */

import type { ScaleId } from './scales';

export interface Exercise {
  readonly root: string;
  readonly scaleId: ScaleId;
}

export interface ExerciseOptions {
  readonly roots: readonly string[];
  readonly scales: readonly ScaleId[];
}

/**
 * Picks a random root + scale, never repeating `previous` when there is any
 * other combination available. Returns `null` if the options are empty.
 */
export function nextExercise(
  rng: () => number,
  options: ExerciseOptions,
  previous: Exercise | null = null,
): Exercise | null {
  const candidates: Exercise[] = [];
  for (const root of options.roots) {
    for (const scaleId of options.scales) {
      if (previous && previous.root === root && previous.scaleId === scaleId) continue;
      candidates.push({ root, scaleId });
    }
  }
  if (candidates.length === 0) {
    // Only the previous combination exists (or nothing at all).
    const [root] = options.roots;
    const [scaleId] = options.scales;
    return root !== undefined && scaleId !== undefined ? { root, scaleId } : null;
  }
  const index = Math.min(candidates.length - 1, Math.floor(rng() * candidates.length));
  return candidates[index] ?? null;
}
