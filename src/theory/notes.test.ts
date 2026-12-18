import { describe, expect, it } from 'vitest';
import {
  midiToFrequency,
  midiToNoteName,
  mod12,
  noteToString,
  notePitchClass,
  parseNote,
  parseNoteWithOctave,
  pitchClassName,
} from './notes';

describe('mod12', () => {
  it('wraps negatives and large values', () => {
    expect(mod12(-1)).toBe(11);
    expect(mod12(-13)).toBe(11);
    expect(mod12(12)).toBe(0);
    expect(mod12(25)).toBe(1);
  });
});

describe('parseNote / noteToString', () => {
  it.each([
    ['C', 0],
    ['C#', 1],
    ['Db', 1],
    ['E', 4],
    ['Fb', 4],
    ['E#', 5],
    ['B#', 0],
    ['Cb', 11],
    ['F##', 7],
    ['Bbb', 9],
  ])('%s has pitch class %i', (name, pc) => {
    expect(notePitchClass(parseNote(name))).toBe(pc);
  });

  it('round-trips note names', () => {
    for (const name of ['C', 'F#', 'Bb', 'G##', 'Dbb']) {
      expect(noteToString(parseNote(name))).toBe(name);
    }
  });

  it('accepts unicode accidentals', () => {
    expect(parseNote('F♯')).toEqual({ letter: 'F', accidental: 1 });
    expect(parseNote('B♭')).toEqual({ letter: 'B', accidental: -1 });
  });

  it.each(['', 'H', 'c', 'C###', 'Cx', 'C4', ' '])('rejects "%s"', (bad) => {
    expect(() => parseNote(bad)).toThrow();
  });
});

describe('parseNoteWithOctave', () => {
  it('uses C4 = 60 and A4 = 69', () => {
    expect(parseNoteWithOctave('C4')).toBe(60);
    expect(parseNoteWithOctave('A4')).toBe(69);
  });

  it('parses the standard guitar strings', () => {
    expect(['E2', 'A2', 'D3', 'G3', 'B3', 'E4'].map(parseNoteWithOctave)).toEqual([40, 45, 50, 55, 59, 64]);
  });

  it('handles accidentals and octave boundaries', () => {
    expect(parseNoteWithOctave('Bb3')).toBe(58);
    expect(parseNoteWithOctave('C#4')).toBe(61);
    expect(parseNoteWithOctave('Cb4')).toBe(59);
    expect(parseNoteWithOctave('B#3')).toBe(60);
  });

  it.each(['E', '2', 'H2', 'E#x'])('rejects "%s"', (bad) => {
    expect(() => parseNoteWithOctave(bad)).toThrow();
  });
});

describe('pitchClassName / midiToNoteName', () => {
  it('uses sharps or flats as requested', () => {
    expect(pitchClassName(1)).toBe('C#');
    expect(pitchClassName(1, 'flat')).toBe('Db');
    expect(pitchClassName(13, 'flat')).toBe('Db');
    expect(pitchClassName(-1)).toBe('B');
  });

  it('names MIDI notes with octave', () => {
    expect(midiToNoteName(40)).toBe('E2');
    expect(midiToNoteName(60)).toBe('C4');
    expect(midiToNoteName(58, 'flat')).toBe('Bb3');
  });
});

describe('midiToFrequency', () => {
  it('A4 is 440 Hz and octaves double', () => {
    expect(midiToFrequency(69)).toBeCloseTo(440, 6);
    expect(midiToFrequency(81)).toBeCloseTo(880, 6);
    expect(midiToFrequency(57)).toBeCloseTo(220, 6);
  });

  it('low E of a guitar is ~82.41 Hz', () => {
    expect(midiToFrequency(40)).toBeCloseTo(82.407, 2);
  });

  it('supports a custom reference pitch', () => {
    expect(midiToFrequency(69, 432)).toBeCloseTo(432, 6);
  });
});
