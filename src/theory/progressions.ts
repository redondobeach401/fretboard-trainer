/**
 * Backing-track progressions (ii-V-I, 12-bar blues) with a suggested scale
 * per chord. Pure functions, no DOM or audio.
 */

import { mod12, notePitchClass, parseNote } from './notes';
import { SCALES, getScale, spellScale } from './scales';
import type { ScaleId } from './scales';

export type ChordQuality = 'maj7' | 'm7' | '7' | 'm7b5';

/** Semitones above the chord root for each quality (closed 7th chords). */
export const CHORD_TONES: Readonly<Record<ChordQuality, readonly number[]>> = {
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  '7': [0, 4, 7, 10],
  m7b5: [0, 3, 6, 10],
};

const QUALITY_SUFFIX: Readonly<Record<ChordQuality, string>> = {
  maj7: 'maj7',
  m7: 'm7',
  '7': '7',
  m7b5: 'm7b5',
};

export interface ScaleSuggestion {
  readonly root: string;
  readonly scaleId: ScaleId;
}

export interface ProgressionChord {
  /** Chord symbol, e.g. "Dm7". */
  readonly symbol: string;
  readonly root: string;
  readonly quality: ChordQuality;
  /** How many bars the chord lasts. */
  readonly bars: number;
  /** Best suggestion first. */
  readonly suggestions: readonly ScaleSuggestion[];
}

export interface Progression {
  readonly id: ProgressionId;
  readonly name: string;
  readonly key: string;
  readonly chords: readonly ProgressionChord[];
  readonly totalBars: number;
}

export type ProgressionId = 'ii-v-i-major' | 'ii-v-i-minor' | 'blues-12';

interface Step {
  /** Major-scale degree (1-based) the chord root sits on, relative to the key. */
  readonly degree: 1 | 2 | 4 | 5;
  readonly quality: ChordQuality;
  readonly bars: number;
  /** `of: 'chord'` builds the scale on the chord root, `'key'` on the tonic. */
  readonly scales: readonly { of: 'chord' | 'key'; id: ScaleId }[];
}

interface Template {
  readonly id: ProgressionId;
  readonly name: string;
  readonly steps: readonly Step[];
}

const BLUES_SCALES: Step['scales'] = [
  { of: 'key', id: 'blues' },
  { of: 'key', id: 'minor-pentatonic' },
  { of: 'chord', id: 'mixolydian' },
];

const blues = (degree: Step['degree']): Step => ({ degree, quality: '7', bars: 1, scales: BLUES_SCALES });

export const PROGRESSIONS: readonly Template[] = [
  {
    id: 'ii-v-i-major',
    name: 'ii–V–I mayor',
    steps: [
      { degree: 2, quality: 'm7', bars: 1, scales: [{ of: 'chord', id: 'dorian' }] },
      { degree: 5, quality: '7', bars: 1, scales: [{ of: 'chord', id: 'mixolydian' }] },
      {
        degree: 1,
        quality: 'maj7',
        bars: 2,
        scales: [
          { of: 'chord', id: 'major' },
          { of: 'chord', id: 'lydian' },
        ],
      },
    ],
  },
  {
    id: 'ii-v-i-minor',
    name: 'ii–V–i menor',
    steps: [
      { degree: 2, quality: 'm7b5', bars: 1, scales: [{ of: 'chord', id: 'locrian' }] },
      { degree: 5, quality: '7', bars: 1, scales: [{ of: 'key', id: 'harmonic-minor' }] },
      {
        degree: 1,
        quality: 'm7',
        bars: 2,
        scales: [
          { of: 'key', id: 'natural-minor' },
          { of: 'key', id: 'dorian' },
        ],
      },
    ],
  },
  {
    id: 'blues-12',
    name: 'Blues de 12 compases',
    // I I I I | IV IV I I | V IV I V
    steps: [1, 1, 1, 1, 4, 4, 1, 1, 5, 4, 1, 5].map((d) => blues(d as Step['degree'])),
  },
];

export function getProgressionTemplate(id: ProgressionId): Template {
  const template = PROGRESSIONS.find((p) => p.id === id);
  if (!template) throw new Error(`Unknown progression: "${id}"`);
  return template;
}

/** Builds a progression in `key` (a tonic note name such as "C" or "Bb"). */
export function buildProgression(id: ProgressionId, key: string): Progression {
  const template = getProgressionTemplate(id);
  const major = spellScale(key, getScale('major'));
  const rootOf = (degree: number): string => {
    const spelled = major[degree - 1];
    if (!spelled) throw new Error(`Invalid degree: ${degree}`);
    return spelled.name;
  };

  const chords = template.steps.map<ProgressionChord>((step) => {
    const root = rootOf(step.degree);
    return {
      symbol: `${root}${QUALITY_SUFFIX[step.quality]}`,
      root,
      quality: step.quality,
      bars: step.bars,
      suggestions: step.scales.map((s) => ({ root: s.of === 'chord' ? root : key, scaleId: s.id })),
    };
  });

  return {
    id,
    name: template.name,
    key,
    chords,
    totalBars: chords.reduce((sum, c) => sum + c.bars, 0),
  };
}

/** Chord sounding at `bar` (0-based, loops over the progression). */
export function chordAtBar(progression: Progression, bar: number): ProgressionChord {
  let position = ((bar % progression.totalBars) + progression.totalBars) % progression.totalBars;
  for (const chord of progression.chords) {
    if (position < chord.bars) return chord;
    position -= chord.bars;
  }
  throw new Error('Empty progression');
}

/** MIDI notes of the chord voiced within the octave starting at `baseMidi` (C3 = 48 by default). */
export function chordMidi(chord: ProgressionChord, baseMidi = 48): number[] {
  const rootMidi = baseMidi + mod12(notePitchClass(parseNote(chord.root)) - baseMidi);
  return CHORD_TONES[chord.quality].map((t) => rootMidi + t);
}

/** MIDI note for the bass: the chord root one octave below `baseMidi`. */
export function bassMidi(chord: ProgressionChord, baseMidi = 48): number {
  return baseMidi + mod12(notePitchClass(parseNote(chord.root)) - baseMidi) - 12;
}

/** True if every suggestion refers to a known scale (guards template typos). */
export function suggestionsAreValid(progression: Progression): boolean {
  return progression.chords.every((c) => c.suggestions.every((s) => SCALES.some((x) => x.id === s.scaleId)));
}
