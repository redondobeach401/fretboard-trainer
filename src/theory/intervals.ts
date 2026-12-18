/**
 * Scale degrees expressed relative to the major scale: "1", "b3", "#4", "7"...
 * Pure functions, no DOM.
 */

/** Semitones above the root of each major-scale degree (1..7). */
const MAJOR_SCALE_SEMITONES = [0, 2, 4, 5, 7, 9, 11] as const;

export interface Degree {
  /** Original label, e.g. "b3". */
  readonly label: string;
  /** Diatonic number 1..7. It determines the letter used when spelling. */
  readonly number: number;
  /** Alteration relative to the major scale (-1 = flat, +1 = sharp). */
  readonly accidental: number;
  /** Semitones above the root. */
  readonly semitones: number;
}

const DEGREE_PATTERN = /^(##|#|bb|b)?([1-7])$/;

/** Parse a degree label ("1", "b3", "#4", "b7"...). Throws if invalid. */
export function parseDegree(label: string): Degree {
  const match = DEGREE_PATTERN.exec(label);
  if (!match) throw new Error(`Invalid scale degree: "${label}"`);
  const symbol = match[1];
  const number = Number(match[2]);
  const accidental = !symbol ? 0 : symbol.startsWith('#') ? symbol.length : -symbol.length;
  return {
    label,
    number,
    accidental,
    semitones: (MAJOR_SCALE_SEMITONES[number - 1] as number) + accidental,
  };
}
