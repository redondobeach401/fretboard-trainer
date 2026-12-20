/** SVG fretboard renderer. Takes plain data from `theory/`; knows nothing about scales itself. */

import type { FretNote } from '../theory';
import { createLayout, fretLineX, getMarkers, noteX, stringY } from './geometry';
import type { Layout } from './geometry';

const SVG_NS = 'http://www.w3.org/2000/svg';

export type LabelMode = 'note' | 'degree' | 'none';

export interface FretboardOptions {
  /** Number of strings (6 for a standard guitar). */
  readonly strings: number;
  readonly frets: number;
  readonly notes: readonly FretNote[];
  readonly labelMode: LabelMode;
  /** Accessible description of what is shown. */
  readonly title: string;
}

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
  parent?: SVGElement,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  parent?.appendChild(node);
  return node;
}

function drawBoard(svg: SVGSVGElement, layout: Layout): void {
  const board = el('g', { class: 'fb-board' }, svg);

  for (const m of getMarkers(layout.frets)) {
    const cx = noteX(layout, m.fret);
    const mid = (layout.top + layout.bottom) / 2;
    const ys = m.double ? [mid - layout.stringSpacing, mid + layout.stringSpacing] : [mid];
    for (const cy of ys) el('circle', { class: 'fb-marker', cx, cy, r: 6 }, board);
  }

  for (let f = 0; f <= layout.frets; f++) {
    const x = fretLineX(layout, f);
    el('line', { class: f === 0 ? 'fb-nut' : 'fb-fret', x1: x, x2: x, y1: layout.top, y2: layout.bottom }, board);
    if (f > 0) {
      const text = el('text', { class: 'fb-fret-number', x: noteX(layout, f), y: layout.bottom + 24 }, board);
      text.textContent = String(f);
    }
  }

  for (let s = 0; s < layout.strings; s++) {
    const y = stringY(layout, s);
    el('line', { class: 'fb-string', x1: layout.nutX, x2: layout.boardRight, y1: y, y2: y, 'stroke-width': 1 + (layout.strings - 1 - s) * 0.35 }, board);
  }
}

function drawNotes(svg: SVGSVGElement, layout: Layout, opts: FretboardOptions): void {
  const group = el('g', { class: 'fb-notes' }, svg);
  for (const n of opts.notes) {
    const cx = noteX(layout, n.fret);
    const cy = stringY(layout, n.string);
    el('circle', { class: n.isRoot ? 'fb-note fb-root' : 'fb-note', cx, cy, r: 12 }, group);
    if (opts.labelMode === 'none') continue;
    const text = el('text', { class: 'fb-note-label', x: cx, y: cy }, group);
    text.textContent = opts.labelMode === 'note' ? n.name : n.degree;
  }
}

/** Build a new SVG element for the given options. Replace the old one to re-render. */
export function renderFretboard(opts: FretboardOptions): SVGSVGElement {
  const layout = createLayout({ frets: opts.frets, strings: opts.strings });
  const svg = el('svg', {
    class: 'fretboard',
    viewBox: `0 0 ${layout.width} ${layout.height}`,
    role: 'img',
    'aria-label': opts.title,
  });
  el('title', {}, svg).textContent = opts.title;
  drawBoard(svg, layout);
  drawNotes(svg, layout, opts);
  return svg;
}
