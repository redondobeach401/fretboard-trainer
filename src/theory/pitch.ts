/**
 * Frequency ↔ note conversion for the tuner. Pure functions, no DOM.
 */

import { midiToFrequency, midiToNoteName } from './notes';
import type { Tuning } from './tunings';

export interface NoteMatch {
  /** Nearest MIDI note. */
  readonly midi: number;
  /** Name with octave, e.g. "E2". */
  readonly name: string;
  /** Deviation in cents, -50..+50 (negative = flat). */
  readonly cents: number;
}

/** Fractional MIDI number of a frequency (A4 = 69). */
export function frequencyToMidi(frequency: number, a4 = 440): number {
  return 69 + 12 * Math.log2(frequency / a4);
}

/** Nearest note and cents deviation. Returns `null` for non-positive or non-finite input. */
export function frequencyToNote(frequency: number, a4 = 440): NoteMatch | null {
  if (!Number.isFinite(frequency) || frequency <= 0) return null;
  const exact = frequencyToMidi(frequency, a4);
  const midi = Math.round(exact);
  return { midi, name: midiToNoteName(midi), cents: (exact - midi) * 100 };
}

export interface StringMatch {
  /** Index into `tuning.strings` (0 = lowest string). */
  readonly index: number;
  readonly targetMidi: number;
  readonly targetName: string;
  readonly targetFrequency: number;
  /** Cents from the open string: negative = flat, positive = sharp. */
  readonly cents: number;
}

/** The open string closest in pitch to `frequency` and how far off it is. */
export function nearestString(tuning: Tuning, frequency: number, a4 = 440): StringMatch | null {
  if (!Number.isFinite(frequency) || frequency <= 0 || tuning.strings.length === 0) return null;
  const exact = frequencyToMidi(frequency, a4);
  let best = 0;
  tuning.strings.forEach((midi, i) => {
    if (Math.abs(midi - exact) < Math.abs((tuning.strings[best] as number) - exact)) best = i;
  });
  const targetMidi = tuning.strings[best] as number;
  return {
    index: best,
    targetMidi,
    targetName: midiToNoteName(targetMidi),
    targetFrequency: midiToFrequency(targetMidi, a4),
    cents: (exact - targetMidi) * 100,
  };
}

/** Within `tolerance` cents counts as in tune. */
export function isInTune(cents: number, tolerance = 5): boolean {
  return Math.abs(cents) <= tolerance;
}
