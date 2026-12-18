import { describe, expect, it } from 'vitest';
import {
  DADGAD_TUNING,
  DROP_D_TUNING,
  PRESET_TUNINGS,
  STANDARD_TUNING,
  createCustomTuning,
  getTuning,
  tuningNoteNames,
} from './tunings';

describe('preset tunings', () => {
  it('standard is E2 A2 D3 G3 B3 E4', () => {
    expect(tuningNoteNames(STANDARD_TUNING)).toEqual(['E2', 'A2', 'D3', 'G3', 'B3', 'E4']);
  });

  it('drop D lowers only the 6th string by a whole tone', () => {
    expect(tuningNoteNames(DROP_D_TUNING)).toEqual(['D2', 'A2', 'D3', 'G3', 'B3', 'E4']);
    expect(STANDARD_TUNING.strings[0]! - DROP_D_TUNING.strings[0]!).toBe(2);
    expect(DROP_D_TUNING.strings.slice(1)).toEqual(STANDARD_TUNING.strings.slice(1));
  });

  it('DADGAD is D2 A2 D3 G3 A3 D4', () => {
    expect(tuningNoteNames(DADGAD_TUNING)).toEqual(['D2', 'A2', 'D3', 'G3', 'A3', 'D4']);
  });

  it('all presets have 6 ascending strings and unique ids', () => {
    for (const tuning of PRESET_TUNINGS) {
      expect(tuning.strings).toHaveLength(6);
      expect([...tuning.strings].sort((a, b) => a - b)).toEqual([...tuning.strings]);
    }
    expect(new Set(PRESET_TUNINGS.map((t) => t.id)).size).toBe(PRESET_TUNINGS.length);
  });

  it('looks up presets by id', () => {
    expect(getTuning('dadgad')).toBe(DADGAD_TUNING);
    expect(getTuning('nope')).toBeUndefined();
  });
});

describe('createCustomTuning', () => {
  it('parses note names with octave', () => {
    const tuning = createCustomTuning(['D2', 'A2', 'D3', 'G3', 'B3', 'E4']);
    expect(tuning.strings).toEqual(DROP_D_TUNING.strings);
    expect(tuning.id).toBe('custom');
  });

  it('supports other string counts and flats', () => {
    expect(createCustomTuning(['B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4']).strings).toHaveLength(7);
    expect(createCustomTuning(['Eb2', 'Ab2']).strings).toEqual([39, 44]);
  });

  it('rejects empty, invalid and out-of-range input', () => {
    expect(() => createCustomTuning([])).toThrow();
    expect(() => createCustomTuning(['E'])).toThrow();
    expect(() => createCustomTuning(['H2'])).toThrow();
    expect(() => createCustomTuning(['C-3'])).toThrow();
    expect(() => createCustomTuning(['G10'])).toThrow();
  });
});
