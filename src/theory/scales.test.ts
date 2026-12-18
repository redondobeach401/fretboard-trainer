import { describe, expect, it } from 'vitest';
import { parseDegree } from './intervals';
import { mod12 } from './notes';
import { ROOT_NAMES, SCALES, getScale, scaleToMidi, spellScale } from './scales';
import type { ScaleId } from './scales';

const names = (root: string, id: ScaleId) => spellScale(root, getScale(id)).map((n) => n.name);

describe('scale registry', () => {
  it('has unique ids and starts every scale on the root', () => {
    const ids = SCALES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const scale of SCALES) expect(scale.degrees[0]).toBe('1');
  });

  it('covers every scale required by the MVP', () => {
    const ids = SCALES.map((s) => s.id);
    for (const id of [
      'major', 'natural-minor', 'harmonic-minor', 'melodic-minor',
      'major-pentatonic', 'minor-pentatonic', 'blues',
      'dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian',
    ]) {
      expect(ids).toContain(id);
    }
  });

  it('keeps degrees strictly ascending', () => {
    for (const scale of SCALES) {
      const semis = scale.degrees.map((d) => parseDegree(d).semitones);
      expect([...semis].sort((a, b) => a - b)).toEqual(semis);
      expect(new Set(semis).size).toBe(semis.length);
      expect(semis.every((s) => s >= 0 && s < 12)).toBe(true);
    }
  });

  it('throws on unknown scale ids', () => {
    expect(() => getScale('nope' as ScaleId)).toThrow();
  });
});

describe('modes are rotations of the major scale', () => {
  const major = getScale('major').degrees.map((d) => parseDegree(d).semitones);
  const rotation = (steps: number) =>
    major.map((_, i) => mod12((major[(i + steps) % 7] as number) - (major[steps] as number)));

  it.each([
    ['major', 0],
    ['dorian', 1],
    ['phrygian', 2],
    ['lydian', 3],
    ['mixolydian', 4],
    ['natural-minor', 5],
    ['locrian', 6],
  ] as const)('%s = major rotated by %i', (id, steps) => {
    const semis = getScale(id).degrees.map((d) => parseDegree(d).semitones);
    expect(semis).toEqual(rotation(steps));
  });
});

describe('spellScale', () => {
  it('spells major scales with one letter per degree', () => {
    expect(names('C', 'major')).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
    expect(names('G', 'major')).toEqual(['G', 'A', 'B', 'C', 'D', 'E', 'F#']);
    expect(names('F', 'major')).toEqual(['F', 'G', 'A', 'Bb', 'C', 'D', 'E']);
    expect(names('Db', 'major')).toEqual(['Db', 'Eb', 'F', 'Gb', 'Ab', 'Bb', 'C']);
    expect(names('F#', 'major')).toEqual(['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'E#']);
  });

  it('spells the minor family', () => {
    expect(names('A', 'natural-minor')).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    expect(names('A', 'harmonic-minor')).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G#']);
    expect(names('A', 'melodic-minor')).toEqual(['A', 'B', 'C', 'D', 'E', 'F#', 'G#']);
    expect(names('C', 'natural-minor')).toEqual(['C', 'D', 'Eb', 'F', 'G', 'Ab', 'Bb']);
  });

  it('spells pentatonics and blues', () => {
    expect(names('C', 'major-pentatonic')).toEqual(['C', 'D', 'E', 'G', 'A']);
    expect(names('A', 'minor-pentatonic')).toEqual(['A', 'C', 'D', 'E', 'G']);
    expect(names('A', 'blues')).toEqual(['A', 'C', 'D', 'Eb', 'E', 'G']);
    expect(names('E', 'blues')).toEqual(['E', 'G', 'A', 'Bb', 'B', 'D']);
  });

  it('spells the Greek modes', () => {
    expect(names('D', 'dorian')).toEqual(['D', 'E', 'F', 'G', 'A', 'B', 'C']);
    expect(names('E', 'phrygian')).toEqual(['E', 'F', 'G', 'A', 'B', 'C', 'D']);
    expect(names('F', 'lydian')).toEqual(['F', 'G', 'A', 'B', 'C', 'D', 'E']);
    expect(names('G', 'mixolydian')).toEqual(['G', 'A', 'B', 'C', 'D', 'E', 'F']);
    expect(names('B', 'locrian')).toEqual(['B', 'C', 'D', 'E', 'F', 'G', 'A']);
  });

  it('every scale starts on its root and uses distinct pitch classes in all 12 roots', () => {
    for (const root of ROOT_NAMES) {
      for (const scale of SCALES) {
        const spelled = spellScale(root, scale);
        expect(spelled[0]?.name).toBe(root);
        expect(new Set(spelled.map((n) => n.pitchClass)).size).toBe(scale.degrees.length);
      }
    }
  });

  it('exposes degree labels, indexes and semitones', () => {
    const [root, , flat3] = spellScale('C', getScale('natural-minor'));
    expect(root).toMatchObject({ degree: '1', degreeIndex: 0, pitchClass: 0, semitones: 0 });
    expect(flat3).toMatchObject({ degree: 'b3', degreeIndex: 2, name: 'Eb', pitchClass: 3, semitones: 3 });
  });
});

describe('ROOT_NAMES', () => {
  it('has 12 distinct pitch classes', () => {
    expect(ROOT_NAMES).toHaveLength(12);
    const pcs = ROOT_NAMES.map((r) => (spellScale(r, getScale('major'))[0] as { pitchClass: number }).pitchClass);
    expect(new Set(pcs).size).toBe(12);
  });
});

describe('scaleToMidi', () => {
  const major = getScale('major');

  it('goes up one octave including the octave root', () => {
    expect(scaleToMidi(60, major)).toEqual([60, 62, 64, 65, 67, 69, 71, 72]);
  });

  it('goes down', () => {
    expect(scaleToMidi(60, major, 'descending')).toEqual([72, 71, 69, 67, 65, 64, 62, 60]);
  });

  it('goes up and down without repeating the top note', () => {
    expect(scaleToMidi(60, major, 'both')).toEqual([60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65, 64, 62, 60]);
  });

  it('works for a pentatonic scale', () => {
    expect(scaleToMidi(57, getScale('minor-pentatonic'))).toEqual([57, 60, 62, 64, 67, 69]);
  });
});
