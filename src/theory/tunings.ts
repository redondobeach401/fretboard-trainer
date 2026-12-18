/**
 * String tunings. Pure functions, no DOM.
 * Strings are listed from the lowest-pitched (6th string on a guitar) to the
 * highest, as MIDI numbers.
 */

import { midiToNoteName, parseNoteWithOctave } from './notes';

export interface Tuning {
  readonly id: string;
  readonly name: string;
  /** Open-string MIDI notes, lowest-pitched string first. */
  readonly strings: readonly number[];
}

export const STANDARD_TUNING: Tuning = {
  id: 'standard',
  name: 'Estándar (E A D G B E)',
  strings: [40, 45, 50, 55, 59, 64],
};

export const DROP_D_TUNING: Tuning = {
  id: 'drop-d',
  name: 'Drop D (D A D G B E)',
  strings: [38, 45, 50, 55, 59, 64],
};

export const DADGAD_TUNING: Tuning = {
  id: 'dadgad',
  name: 'DADGAD',
  strings: [38, 45, 50, 55, 57, 62],
};

export const PRESET_TUNINGS: readonly Tuning[] = [STANDARD_TUNING, DROP_D_TUNING, DADGAD_TUNING];

export function getTuning(id: string): Tuning | undefined {
  return PRESET_TUNINGS.find((t) => t.id === id);
}

/**
 * Build a custom tuning from note names with octave, lowest string first
 * (e.g. ["D2", "A2", "D3", "G3", "B3", "E4"]). Throws on invalid input.
 */
export function createCustomTuning(notes: readonly string[]): Tuning {
  if (notes.length === 0) throw new Error('A tuning needs at least one string');
  const strings = notes.map((n) => {
    const midi = parseNoteWithOctave(n);
    if (midi < 0 || midi > 127) throw new Error(`Note out of MIDI range: "${n}"`);
    return midi;
  });
  return {
    id: 'custom',
    name: `Personalizada (${notes.join(' ')})`,
    strings,
  };
}

/** Open-string names with octave, lowest first, e.g. ["E2", "A2", ...]. */
export function tuningNoteNames(tuning: Tuning): string[] {
  return tuning.strings.map((midi) => midiToNoteName(midi));
}
