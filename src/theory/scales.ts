/**
 * Scale definitions and spelling. Pure functions, no DOM.
 *
 * A scale is just a list of degree labels relative to the major scale
 * (e.g. dorian = 1 2 b3 4 5 6 b7). Semitones and note names are derived,
 * so every scale is spelled correctly (F# major has E#, not F).
 */

import { parseDegree } from './intervals';
import { LETTERS, letterPitchClass, mod12, noteToString, parseNote } from './notes';
import type { Note } from './notes';

export type ScaleId =
  | 'major'
  | 'natural-minor'
  | 'harmonic-minor'
  | 'melodic-minor'
  | 'major-pentatonic'
  | 'minor-pentatonic'
  | 'blues'
  | 'dorian'
  | 'phrygian'
  | 'lydian'
  | 'mixolydian'
  | 'locrian';

export interface ScaleDefinition {
  readonly id: ScaleId;
  readonly name: string;
  /** Degree labels, starting with "1". */
  readonly degrees: readonly string[];
}

/**
 * Ionian (major) and aeolian (natural minor) are exposed as "major" and
 * "natural-minor"; the remaining modes keep their Greek names.
 */
export const SCALES: readonly ScaleDefinition[] = [
  { id: 'major', name: 'Mayor (jónico)', degrees: ['1', '2', '3', '4', '5', '6', '7'] },
  { id: 'natural-minor', name: 'Menor natural (eolio)', degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7'] },
  { id: 'harmonic-minor', name: 'Menor armónica', degrees: ['1', '2', 'b3', '4', '5', 'b6', '7'] },
  { id: 'melodic-minor', name: 'Menor melódica', degrees: ['1', '2', 'b3', '4', '5', '6', '7'] },
  { id: 'major-pentatonic', name: 'Pentatónica mayor', degrees: ['1', '2', '3', '5', '6'] },
  { id: 'minor-pentatonic', name: 'Pentatónica menor', degrees: ['1', 'b3', '4', '5', 'b7'] },
  { id: 'blues', name: 'Blues', degrees: ['1', 'b3', '4', 'b5', '5', 'b7'] },
  { id: 'dorian', name: 'Dórico', degrees: ['1', '2', 'b3', '4', '5', '6', 'b7'] },
  { id: 'phrygian', name: 'Frigio', degrees: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'] },
  { id: 'lydian', name: 'Lidio', degrees: ['1', '2', '3', '#4', '5', '6', '7'] },
  { id: 'mixolydian', name: 'Mixolidio', degrees: ['1', '2', '3', '4', '5', '6', 'b7'] },
  { id: 'locrian', name: 'Locrio', degrees: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'] },
];

export function getScale(id: ScaleId): ScaleDefinition {
  const scale = SCALES.find((s) => s.id === id);
  if (!scale) throw new Error(`Unknown scale: "${id}"`);
  return scale;
}

/** The 12 selectable roots, with the spelling most common on guitar. */
export const ROOT_NAMES: readonly string[] = [
  'C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B',
];

/** One note of a spelled scale. */
export interface SpelledNote {
  /** Degree label, e.g. "b3". */
  readonly degree: string;
  /** Position within the scale, 0-based (the root is 0). */
  readonly degreeIndex: number;
  readonly note: Note;
  /** Note name, e.g. "Eb". */
  readonly name: string;
  readonly pitchClass: number;
  /** Semitones above the root. */
  readonly semitones: number;
}

/** Spell a scale from a root: one distinct letter per diatonic degree. */
export function spellScale(root: Note | string, scale: ScaleDefinition): SpelledNote[] {
  const rootNote = typeof root === 'string' ? parseNote(root) : root;
  const rootLetterIndex = LETTERS.indexOf(rootNote.letter);
  const rootPitchClass = mod12(letterPitchClass(rootNote.letter) + rootNote.accidental);

  return scale.degrees.map((label, degreeIndex) => {
    const degree = parseDegree(label);
    const letter = LETTERS[(rootLetterIndex + degree.number - 1) % 7] as Note['letter'];
    const pitchClass = mod12(rootPitchClass + degree.semitones);
    let accidental = mod12(pitchClass - letterPitchClass(letter));
    if (accidental > 6) accidental -= 12;
    const note: Note = { letter, accidental };
    return {
      degree: label,
      degreeIndex,
      note,
      name: noteToString(note),
      pitchClass,
      semitones: degree.semitones,
    };
  });
}

export type PlayDirection = 'ascending' | 'descending' | 'both';

/**
 * MIDI notes to play a scale one octave, including the octave root.
 * `both` goes up and back down without repeating the top note.
 */
export function scaleToMidi(
  rootMidi: number,
  scale: ScaleDefinition,
  direction: PlayDirection = 'ascending',
): number[] {
  const ascending = [...scale.degrees.map((d) => rootMidi + parseDegree(d).semitones), rootMidi + 12];
  const descending = [...ascending].reverse();
  if (direction === 'ascending') return ascending;
  if (direction === 'descending') return descending;
  return [...ascending, ...descending.slice(1)];
}
