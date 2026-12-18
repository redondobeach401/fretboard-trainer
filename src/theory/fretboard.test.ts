import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FRETS,
  filterByFretRange,
  getScaleNotesOnFretboard,
  getScalePositions,
} from './fretboard';
import { mod12 } from './notes';
import { SCALES, getScale, spellScale } from './scales';
import { DADGAD_TUNING, DROP_D_TUNING, STANDARD_TUNING } from './tunings';

const cMajor = getScale('major');
const aMinorPent = getScale('minor-pentatonic');

describe('getScaleNotesOnFretboard', () => {
  const notes = getScaleNotesOnFretboard(STANDARD_TUNING, 'C', cMajor);
  const at = (string: number, fret: number) => notes.find((n) => n.string === string && n.fret === fret);

  it('uses 22 frets by default', () => {
    expect(DEFAULT_FRETS).toBe(22);
    expect(Math.max(...notes.map((n) => n.fret))).toBe(22);
  });

  it('places notes where they belong on the standard neck', () => {
    expect(at(0, 0)).toMatchObject({ name: 'E', degree: '3' }); // open 6th string
    expect(at(0, 1)).toMatchObject({ name: 'F', degree: '4' });
    expect(at(0, 8)).toMatchObject({ name: 'C', degree: '1', isRoot: true });
    expect(at(1, 3)).toMatchObject({ name: 'C', isRoot: true }); // A string, 3rd fret
    expect(at(5, 12)).toMatchObject({ name: 'E', degree: '3' });
  });

  it('omits notes outside the scale', () => {
    expect(at(0, 2)).toBeUndefined(); // F#
    expect(at(0, 4)).toBeUndefined(); // G#
  });

  it('only contains scale pitch classes, consistent with MIDI', () => {
    const allowed = new Set(spellScale('C', cMajor).map((n) => n.pitchClass));
    for (const n of notes) {
      expect(allowed.has(mod12(n.midi))).toBe(true);
      expect(n.midi).toBe((STANDARD_TUNING.strings[n.string] as number) + n.fret);
    }
  });

  it('finds every scale note: count matches a brute-force count', () => {
    const allowed = new Set(spellScale('C', cMajor).map((n) => n.pitchClass));
    let expected = 0;
    for (const open of STANDARD_TUNING.strings) {
      for (let fret = 0; fret <= 22; fret++) if (allowed.has(mod12(open + fret))) expected++;
    }
    expect(notes).toHaveLength(expected);
  });

  it('marks exactly the root notes as roots', () => {
    expect(notes.filter((n) => n.isRoot).every((n) => n.pitchClass === 0)).toBe(true);
    expect(notes.filter((n) => n.pitchClass === 0).every((n) => n.isRoot)).toBe(true);
  });

  it('is ordered by string, then fret', () => {
    for (let i = 1; i < notes.length; i++) {
      const prev = notes[i - 1]!;
      const cur = notes[i]!;
      expect(cur.string > prev.string || (cur.string === prev.string && cur.fret > prev.fret)).toBe(true);
    }
  });

  it('respects a custom fret count', () => {
    const short = getScaleNotesOnFretboard(STANDARD_TUNING, 'C', cMajor, 12);
    expect(Math.max(...short.map((n) => n.fret))).toBe(12);
  });

  it('uses the spelling of the root (flats vs sharps)', () => {
    const eb = getScaleNotesOnFretboard(STANDARD_TUNING, 'Eb', cMajor);
    expect(eb.find((n) => n.isRoot)?.name).toBe('Eb');
    const dSharp = getScaleNotesOnFretboard(STANDARD_TUNING, 'D#', cMajor);
    expect(dSharp.find((n) => n.isRoot)?.name).toBe('D#');
  });

  it('follows the tuning', () => {
    const drop = getScaleNotesOnFretboard(DROP_D_TUNING, 'D', cMajor);
    expect(drop.find((n) => n.string === 0 && n.fret === 0)).toMatchObject({ name: 'D', isRoot: true });
    const dadgad = getScaleNotesOnFretboard(DADGAD_TUNING, 'A', aMinorPent);
    expect(dadgad.find((n) => n.string === 4 && n.fret === 0)).toMatchObject({ name: 'A', isRoot: true });
  });

  it('works for every scale and every tuning without duplicates', () => {
    for (const scale of SCALES) {
      for (const tuning of [STANDARD_TUNING, DROP_D_TUNING, DADGAD_TUNING]) {
        const result = getScaleNotesOnFretboard(tuning, 'F#', scale);
        const keys = result.map((n) => `${n.string}:${n.fret}`);
        expect(new Set(keys).size).toBe(keys.length);
      }
    }
  });
});

describe('filterByFretRange', () => {
  const notes = getScaleNotesOnFretboard(STANDARD_TUNING, 'A', aMinorPent);

  it('keeps notes within the inclusive range', () => {
    const box = filterByFretRange(notes, 5, 8);
    expect(box.length).toBeGreaterThan(0);
    expect(box.every((n) => n.fret >= 5 && n.fret <= 8)).toBe(true);
  });

  it('A minor pentatonic box 1 has 2 notes per string', () => {
    const box = filterByFretRange(notes, 5, 8);
    for (let s = 0; s < 6; s++) expect(box.filter((n) => n.string === s)).toHaveLength(2);
  });

  it('returns an empty list for an empty range', () => {
    expect(filterByFretRange(notes, 10, 5)).toEqual([]);
  });
});

describe('getScalePositions', () => {
  it('A minor pentatonic includes the classic box 1 at frets 5-8', () => {
    const positions = getScalePositions(STANDARD_TUNING, 'A', aMinorPent);
    expect(positions.some((p) => p.minFret === 5 && p.maxFret === 8 && p.anchorDegree === '1')).toBe(true);
  });

  it('C major has 7 anchors per octave on the low E string', () => {
    const positions = getScalePositions(STANDARD_TUNING, 'C', cMajor);
    expect(positions.filter((p) => p.minFret < 12)).toHaveLength(7);
    expect(positions.find((p) => p.anchorDegree === '1')?.minFret).toBe(8);
  });

  it('is sorted by fret, indexed from 0, and stays within the neck', () => {
    for (const scale of SCALES) {
      const positions = getScalePositions(STANDARD_TUNING, 'D', scale);
      positions.forEach((p, i) => {
        expect(p.index).toBe(i);
        expect(p.minFret).toBeGreaterThanOrEqual(0);
        expect(p.maxFret).toBeLessThanOrEqual(DEFAULT_FRETS);
        expect(p.maxFret).toBeGreaterThanOrEqual(p.minFret);
        if (i > 0) expect(p.minFret).toBeGreaterThanOrEqual(positions[i - 1]!.minFret);
      });
    }
  });

  it('uses 4-fret windows for pentatonics/blues and 5 for heptatonic scales', () => {
    const pent = getScalePositions(STANDARD_TUNING, 'A', aMinorPent)[0]!;
    expect(pent.maxFret - pent.minFret).toBe(3);
    const blues = getScalePositions(STANDARD_TUNING, 'A', getScale('blues'))[0]!;
    expect(blues.maxFret - blues.minFret).toBe(3);
    const major = getScalePositions(STANDARD_TUNING, 'C', cMajor)[0]!;
    expect(major.maxFret - major.minFret).toBe(4);
  });

  it('every position window contains scale notes on all strings', () => {
    const notes = getScaleNotesOnFretboard(STANDARD_TUNING, 'G', cMajor);
    for (const p of getScalePositions(STANDARD_TUNING, 'G', cMajor)) {
      const inBox = filterByFretRange(notes, p.minFret, p.maxFret);
      for (let s = 0; s < 6; s++) expect(inBox.some((n) => n.string === s)).toBe(true);
    }
  });

  it('adapts to the tuning', () => {
    const std = getScalePositions(STANDARD_TUNING, 'A', aMinorPent);
    const dadgad = getScalePositions(DADGAD_TUNING, 'A', aMinorPent);
    // Lowest string is D in DADGAD: A is on fret 7 instead of fret 5.
    expect(dadgad.find((p) => p.anchorDegree === '1')?.minFret).toBe(7);
    expect(std.find((p) => p.anchorDegree === '1')?.minFret).toBe(5);
  });

  it('returns nothing for a tuning without strings', () => {
    expect(getScalePositions({ id: 'x', name: 'x', strings: [] }, 'C', cMajor)).toEqual([]);
  });
});
