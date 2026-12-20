import { describe, expect, it } from 'vitest';
import { createLayout, fretLineX, getMarkers, noteX, stringY } from './geometry';

const layout = createLayout({ frets: 22, strings: 6 });

describe('fretLineX', () => {
  it('puts fret 0 on the nut and the last fret on the right edge', () => {
    expect(fretLineX(layout, 0)).toBeCloseTo(layout.nutX);
    expect(fretLineX(layout, 22)).toBeCloseTo(layout.boardRight);
  });

  it('shrinks the spacing along the neck', () => {
    const first = fretLineX(layout, 1) - fretLineX(layout, 0);
    const last = fretLineX(layout, 22) - fretLineX(layout, 21);
    expect(last).toBeLessThan(first);
  });
});

describe('noteX', () => {
  it('draws open strings left of the nut', () => {
    expect(noteX(layout, 0)).toBeLessThan(layout.nutX);
  });

  it('centres fretted notes between their fret lines', () => {
    const x = noteX(layout, 5);
    expect(x).toBeGreaterThan(fretLineX(layout, 4));
    expect(x).toBeLessThan(fretLineX(layout, 5));
  });
});

describe('stringY', () => {
  it('draws the lowest string at the bottom and the highest at the top', () => {
    expect(stringY(layout, 0)).toBe(layout.bottom);
    expect(stringY(layout, 5)).toBe(layout.top);
  });
});

describe('getMarkers', () => {
  it('has a double marker at the 12th fret', () => {
    expect(getMarkers(22).find((m) => m.fret === 12)?.double).toBe(true);
  });

  it('omits markers beyond the last fret', () => {
    expect(getMarkers(12).map((m) => m.fret)).toEqual([3, 5, 7, 9, 12]);
  });
});
