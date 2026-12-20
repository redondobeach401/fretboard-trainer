/**
 * Fretboard layout maths. Pure functions, no DOM, so they can be unit-tested.
 * Coordinates are in SVG user units; the nut is at x = `nutX`.
 */

export interface LayoutOptions {
  readonly frets: number;
  readonly strings: number;
  readonly width?: number;
  readonly stringSpacing?: number;
}

export interface Layout {
  readonly width: number;
  readonly height: number;
  /** x of the nut (fret 0 line). Open-string notes are drawn to its left. */
  readonly nutX: number;
  readonly boardRight: number;
  readonly top: number;
  readonly bottom: number;
  readonly frets: number;
  readonly strings: number;
  readonly stringSpacing: number;
}

const MARGIN_LEFT = 44;
const MARGIN_RIGHT = 16;
const MARGIN_Y = 28;

export function createLayout({ frets, strings, width = 1200, stringSpacing = 34 }: LayoutOptions): Layout {
  const boardHeight = stringSpacing * (strings - 1);
  return {
    width,
    height: boardHeight + MARGIN_Y * 2 + 16,
    nutX: MARGIN_LEFT,
    boardRight: width - MARGIN_RIGHT,
    top: MARGIN_Y,
    bottom: MARGIN_Y + boardHeight,
    frets,
    strings,
    stringSpacing,
  };
}

/** x of fret line `fret` (0 = nut). Spacing shrinks along the neck like a real guitar. */
export function fretLineX(layout: Layout, fret: number): number {
  const scale = 1 - 2 ** (-layout.frets / 12);
  const ratio = (1 - 2 ** (-fret / 12)) / scale;
  return layout.nutX + ratio * (layout.boardRight - layout.nutX);
}

/** x of the centre of a note at `fret`: between its fret lines, or left of the nut when open. */
export function noteX(layout: Layout, fret: number): number {
  if (fret === 0) return layout.nutX - 20;
  return (fretLineX(layout, fret - 1) + fretLineX(layout, fret)) / 2;
}

/** y of a string. String 0 is the lowest-pitched, drawn at the bottom like a chord chart. */
export function stringY(layout: Layout, string: number): number {
  return layout.bottom - string * layout.stringSpacing;
}

/** Frets that carry a single position marker (dot). */
const SINGLE_MARKERS = [3, 5, 7, 9, 15, 17, 19, 21];
/** Frets that carry a double marker. */
const DOUBLE_MARKERS = [12, 24];

export interface Marker {
  readonly fret: number;
  readonly double: boolean;
}

export function getMarkers(frets: number): Marker[] {
  return [
    ...SINGLE_MARKERS.map((fret) => ({ fret, double: false })),
    ...DOUBLE_MARKERS.map((fret) => ({ fret, double: true })),
  ]
    .filter((m) => m.fret <= frets)
    .sort((a, b) => a.fret - b.fret);
}
