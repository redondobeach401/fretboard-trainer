import { describe, expect, it } from 'vitest';
import { parseDegree } from './intervals';

describe('parseDegree', () => {
  it.each([
    ['1', 0],
    ['2', 2],
    ['3', 4],
    ['4', 5],
    ['5', 7],
    ['6', 9],
    ['7', 11],
    ['b2', 1],
    ['b3', 3],
    ['#4', 6],
    ['b5', 6],
    ['b6', 8],
    ['b7', 10],
    ['bb7', 9],
  ])('%s is %i semitones', (label, semitones) => {
    expect(parseDegree(label).semitones).toBe(semitones);
  });

  it('exposes the diatonic number and accidental', () => {
    expect(parseDegree('b3')).toEqual({ label: 'b3', number: 3, accidental: -1, semitones: 3 });
    expect(parseDegree('#4')).toEqual({ label: '#4', number: 4, accidental: 1, semitones: 6 });
  });

  it.each(['', '0', '8', 'x3', '3b', 'bbb3'])('rejects "%s"', (bad) => {
    expect(() => parseDegree(bad)).toThrow();
  });
});
