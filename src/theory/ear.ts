/**
 * Ear-training questions (intervals and chords). Pure: the random source is
 * injected so questions are reproducible in tests.
 */

export type EarKind = 'interval' | 'chord';
export type IntervalDirection = 'ascending' | 'descending' | 'harmonic';

export interface EarItem {
  readonly id: string;
  readonly name: string;
  /** Semitones above the lowest note, ascending, starting at 0. */
  readonly semitones: readonly number[];
}

export const EAR_INTERVALS: readonly EarItem[] = [
  { id: 'm2', name: 'Segunda menor', semitones: [0, 1] },
  { id: 'M2', name: 'Segunda mayor', semitones: [0, 2] },
  { id: 'm3', name: 'Tercera menor', semitones: [0, 3] },
  { id: 'M3', name: 'Tercera mayor', semitones: [0, 4] },
  { id: 'P4', name: 'Cuarta justa', semitones: [0, 5] },
  { id: 'TT', name: 'Tritono', semitones: [0, 6] },
  { id: 'P5', name: 'Quinta justa', semitones: [0, 7] },
  { id: 'm6', name: 'Sexta menor', semitones: [0, 8] },
  { id: 'M6', name: 'Sexta mayor', semitones: [0, 9] },
  { id: 'm7', name: 'Séptima menor', semitones: [0, 10] },
  { id: 'M7', name: 'Séptima mayor', semitones: [0, 11] },
  { id: 'P8', name: 'Octava', semitones: [0, 12] },
];

export const EAR_CHORDS: readonly EarItem[] = [
  { id: 'maj', name: 'Mayor', semitones: [0, 4, 7] },
  { id: 'min', name: 'Menor', semitones: [0, 3, 7] },
  { id: 'dim', name: 'Disminuido', semitones: [0, 3, 6] },
  { id: 'aug', name: 'Aumentado', semitones: [0, 4, 8] },
  { id: 'maj7', name: 'Mayor séptima', semitones: [0, 4, 7, 11] },
  { id: 'min7', name: 'Menor séptima', semitones: [0, 3, 7, 10] },
  { id: 'dom7', name: 'Dominante (7)', semitones: [0, 4, 7, 10] },
  { id: 'm7b5', name: 'Semidisminuido', semitones: [0, 3, 6, 10] },
];

export interface EarQuestion {
  readonly kind: EarKind;
  /** `id` of the correct item. */
  readonly answerId: string;
  /** MIDI notes in playing order. */
  readonly notes: readonly number[];
  /** `true` if the notes sound together. */
  readonly simultaneous: boolean;
  readonly direction: IntervalDirection | null;
}

export interface EarOptions {
  readonly kind: EarKind;
  /** Ids to draw from; empty means all items of the kind. */
  readonly pool?: readonly string[];
  readonly direction?: IntervalDirection;
  /** Range for the lowest note, inclusive (MIDI). */
  readonly lowestMidi?: number;
  readonly highestMidi?: number;
}

export function earItems(kind: EarKind): readonly EarItem[] {
  return kind === 'interval' ? EAR_INTERVALS : EAR_CHORDS;
}

export function getEarItem(kind: EarKind, id: string): EarItem | undefined {
  return earItems(kind).find((i) => i.id === id);
}

const pick = <T>(rng: () => number, items: readonly T[]): T =>
  items[Math.min(items.length - 1, Math.floor(rng() * items.length))] as T;

/**
 * Builds a random question. Returns `null` if the pool matches no item.
 * Chords always sound together; intervals follow `direction`.
 */
export function generateEarQuestion(rng: () => number, options: EarOptions): EarQuestion | null {
  const all = earItems(options.kind);
  const pool = options.pool?.length ? all.filter((i) => options.pool?.includes(i.id)) : all;
  if (pool.length === 0) return null;

  const item = pick(rng, pool);
  const low = options.lowestMidi ?? 48;
  const high = Math.max(low, options.highestMidi ?? 67);
  const root = low + Math.min(high - low, Math.floor(rng() * (high - low + 1)));
  const notes = item.semitones.map((s) => root + s);

  if (options.kind === 'chord') {
    return { kind: 'chord', answerId: item.id, notes, simultaneous: true, direction: null };
  }
  const direction = options.direction ?? 'ascending';
  return {
    kind: 'interval',
    answerId: item.id,
    notes: direction === 'descending' ? [...notes].reverse() : notes,
    simultaneous: direction === 'harmonic',
    direction,
  };
}

export function isCorrect(question: EarQuestion, answerId: string): boolean {
  return question.answerId === answerId;
}

export interface EarTally {
  readonly correct: number;
  readonly total: number;
}

export type EarStats = Readonly<Record<string, EarTally>>;

/** Key used for stats: `interval:m3`, `chord:dom7`. */
export const earStatKey = (kind: EarKind, id: string): string => `${kind}:${id}`;

/** Returns new stats with the answer recorded against the question's item. */
export function recordAnswer(stats: EarStats, question: EarQuestion, answerId: string): EarStats {
  const key = earStatKey(question.kind, question.answerId);
  const prev = stats[key] ?? { correct: 0, total: 0 };
  return {
    ...stats,
    [key]: { correct: prev.correct + (isCorrect(question, answerId) ? 1 : 0), total: prev.total + 1 },
  };
}

export function accuracy(tally: EarTally): number | null {
  return tally.total === 0 ? null : tally.correct / tally.total;
}
