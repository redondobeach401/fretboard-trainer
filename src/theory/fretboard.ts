/**
 * Mapping a scale onto a fretboard. Pure functions, no DOM.
 *
 * String indexes follow the tuning: index 0 is the lowest-pitched string
 * (6th string on a guitar). The UI decides how to draw them.
 */

import { mod12, parseNote } from './notes';
import type { Note } from './notes';
import { spellScale } from './scales';
import type { ScaleDefinition } from './scales';
import type { Tuning } from './tunings';

export const DEFAULT_FRETS = 22;

/** A scale note at a given string and fret. Fret 0 is the open string. */
export interface FretNote {
  readonly string: number;
  readonly fret: number;
  readonly midi: number;
  readonly pitchClass: number;
  /** Degree label, e.g. "b3". */
  readonly degree: string;
  readonly degreeIndex: number;
  /** Note name, e.g. "Eb". */
  readonly name: string;
  readonly isRoot: boolean;
}

/** All notes of a scale on the fretboard (frets 0..`frets`), ordered by string then fret. */
export function getScaleNotesOnFretboard(
  tuning: Tuning,
  root: Note | string,
  scale: ScaleDefinition,
  frets: number = DEFAULT_FRETS,
): FretNote[] {
  const rootNote = typeof root === 'string' ? parseNote(root) : root;
  const spelled = spellScale(rootNote, scale);
  const byPitchClass = new Map(spelled.map((n) => [n.pitchClass, n]));

  const result: FretNote[] = [];
  tuning.strings.forEach((openMidi, string) => {
    for (let fret = 0; fret <= frets; fret++) {
      const midi = openMidi + fret;
      const match = byPitchClass.get(mod12(midi));
      if (!match) continue;
      result.push({
        string,
        fret,
        midi,
        pitchClass: match.pitchClass,
        degree: match.degree,
        degreeIndex: match.degreeIndex,
        name: match.name,
        isRoot: match.degreeIndex === 0,
      });
    }
  });
  return result;
}

/** Keep only the notes whose fret lies in [minFret, maxFret], both inclusive. */
export function filterByFretRange(notes: readonly FretNote[], minFret: number, maxFret: number): FretNote[] {
  return notes.filter((n) => n.fret >= minFret && n.fret <= maxFret);
}

/** A fretboard zone ("box") anchored on a scale note of the lowest string. */
export interface ScalePosition {
  /** 0-based index, ordered from the nut upwards. */
  readonly index: number;
  /** Degree label of the anchor note on the lowest string. */
  readonly anchorDegree: string;
  readonly minFret: number;
  readonly maxFret: number;
}

/**
 * Scales with at most this many notes (pentatonics, blues) use narrower
 * positions: 4 frets instead of 5.
 */
const SMALL_SCALE_MAX_NOTES = 6;

/**
 * Positions of a scale along the neck.
 *
 * Each scale note on the lowest string anchors one window of 5 frets (4 for
 * pentatonic/blues scales), repeated an octave higher when it fits. It is an
 * approximation of the usual 7-position / pentatonic-box systems: neighbouring
 * windows overlap, as real positions do.
 */
export function getScalePositions(
  tuning: Tuning,
  root: Note | string,
  scale: ScaleDefinition,
  frets: number = DEFAULT_FRETS,
): ScalePosition[] {
  const lowestOpen = tuning.strings[0];
  if (lowestOpen === undefined) return [];

  const width = scale.degrees.length <= SMALL_SCALE_MAX_NOTES ? 4 : 5;
  const starts: { fret: number; anchorDegree: string }[] = [];

  for (const note of spellScale(root, scale)) {
    const baseFret = mod12(note.pitchClass - lowestOpen);
    for (let fret = baseFret; fret <= frets - 2; fret += 12) {
      starts.push({ fret, anchorDegree: note.degree });
    }
  }

  return starts
    .sort((a, b) => a.fret - b.fret)
    .map((s, index) => ({
      index,
      anchorDegree: s.anchorDegree,
      minFret: s.fret,
      maxFret: Math.min(s.fret + width - 1, frets),
    }));
}
