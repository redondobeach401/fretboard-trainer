/**
 * Notes, pitch classes and MIDI helpers. Pure functions, no DOM.
 *
 * Conventions:
 *  - Pitch class: integer 0..11 (C = 0).
 *  - MIDI: C4 = 60, A4 = 69 (scientific pitch notation, middle C = C4).
 *  - A spelled `Note` keeps its letter, so C# and Db are different notes
 *    that share the same pitch class.
 */

export type Letter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';

export const LETTERS: readonly Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

const LETTER_PITCH_CLASS: Readonly<Record<Letter, number>> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

/** A spelled note: letter plus accidental (+1 = sharp, -1 = flat, ±2 = double). */
export interface Note {
  readonly letter: Letter;
  readonly accidental: number;
}

export type AccidentalPreference = 'sharp' | 'flat';

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

/** Positive modulo 12. */
export function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

export function letterPitchClass(letter: Letter): number {
  return LETTER_PITCH_CLASS[letter];
}

export function notePitchClass(note: Note): number {
  return mod12(LETTER_PITCH_CLASS[note.letter] + note.accidental);
}

export function noteToString(note: Note): string {
  const acc =
    note.accidental >= 0 ? '#'.repeat(note.accidental) : 'b'.repeat(-note.accidental);
  return `${note.letter}${acc}`;
}

const NOTE_PATTERN = /^([A-G])(##|#|bb|b)?$/;
const NOTE_OCTAVE_PATTERN = /^([A-G])(##|#|bb|b)?(-?\d+)$/;

function accidentalValue(symbol: string | undefined): number {
  if (!symbol) return 0;
  return symbol.startsWith('#') ? symbol.length : -symbol.length;
}

function normalizeSymbols(text: string): string {
  return text.trim().replaceAll('♯', '#').replaceAll('♭', 'b');
}

/** Parse a note name such as "C", "F#", "Bb" or "G##". Throws if invalid. */
export function parseNote(text: string): Note {
  const match = NOTE_PATTERN.exec(normalizeSymbols(text));
  if (!match) throw new Error(`Invalid note name: "${text}"`);
  return { letter: match[1] as Letter, accidental: accidentalValue(match[2]) };
}

/** Parse a note with octave, e.g. "E2" or "Bb3", into a MIDI number. Throws if invalid. */
export function parseNoteWithOctave(text: string): number {
  const match = NOTE_OCTAVE_PATTERN.exec(normalizeSymbols(text));
  if (!match) throw new Error(`Invalid note with octave: "${text}"`);
  const letter = match[1] as Letter;
  const octave = Number(match[3]);
  return (octave + 1) * 12 + LETTER_PITCH_CLASS[letter] + accidentalValue(match[2]);
}

/** Name of a pitch class, choosing sharps or flats for the black keys. */
export function pitchClassName(pitchClass: number, preference: AccidentalPreference = 'sharp'): string {
  const names = preference === 'sharp' ? SHARP_NAMES : FLAT_NAMES;
  return names[mod12(pitchClass)] as string;
}

/** Name of a MIDI note with octave, e.g. 40 -> "E2". */
export function midiToNoteName(midi: number, preference: AccidentalPreference = 'sharp'): string {
  const octave = Math.floor(midi / 12) - 1;
  return `${pitchClassName(midi, preference)}${octave}`;
}

/** Equal-tempered frequency in Hz. A4 (MIDI 69) = `a4` Hz (440 by default). */
export function midiToFrequency(midi: number, a4 = 440): number {
  return a4 * 2 ** ((midi - 69) / 12);
}
