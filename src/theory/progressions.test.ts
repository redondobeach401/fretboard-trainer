import { describe, expect, it } from 'vitest';
import { PROGRESSIONS, bassMidi, buildProgression, chordAtBar, chordMidi, suggestionsAreValid } from './progressions';

describe('buildProgression', () => {
  it('ii–V–I mayor en C', () => {
    const p = buildProgression('ii-v-i-major', 'C');
    expect(p.chords.map((c) => c.symbol)).toEqual(['Dm7', 'G7', 'Cmaj7']);
    expect(p.totalBars).toBe(4);
    expect(p.chords[0]?.suggestions[0]).toEqual({ root: 'D', scaleId: 'dorian' });
    expect(p.chords[2]?.suggestions[0]).toEqual({ root: 'C', scaleId: 'major' });
  });

  it('deletrea bien en tonalidades con bemoles y sostenidos', () => {
    expect(buildProgression('ii-v-i-major', 'Bb').chords.map((c) => c.symbol)).toEqual(['Cm7', 'F7', 'Bbmaj7']);
    expect(buildProgression('ii-v-i-major', 'F#').chords.map((c) => c.symbol)).toEqual(['G#m7', 'C#7', 'F#maj7']);
  });

  it('ii–V–i menor usa m7b5, V7 con armónica y i m7', () => {
    const p = buildProgression('ii-v-i-minor', 'A');
    expect(p.chords.map((c) => c.symbol)).toEqual(['Bm7b5', 'E7', 'Am7']);
    expect(p.chords[1]?.suggestions[0]).toEqual({ root: 'A', scaleId: 'harmonic-minor' });
    expect(p.chords[2]?.suggestions[0]).toEqual({ root: 'A', scaleId: 'natural-minor' });
  });

  it('blues de 12 compases en E', () => {
    const p = buildProgression('blues-12', 'E');
    expect(p.totalBars).toBe(12);
    const bars = Array.from({ length: 12 }, (_, i) => chordAtBar(p, i).symbol);
    expect(bars).toEqual(['E7', 'E7', 'E7', 'E7', 'A7', 'A7', 'E7', 'E7', 'B7', 'A7', 'E7', 'B7']);
    expect(p.chords[0]?.suggestions[0]).toEqual({ root: 'E', scaleId: 'blues' });
  });

  it('todas las plantillas y tonalidades dan sugerencias válidas', () => {
    for (const t of PROGRESSIONS) {
      for (const key of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) {
        const p = buildProgression(t.id, key);
        expect(suggestionsAreValid(p)).toBe(true);
        expect(p.chords.every((c) => c.suggestions.length > 0)).toBe(true);
      }
    }
  });
});

describe('chordAtBar', () => {
  it('respeta la duración de cada acorde y se repite en bucle', () => {
    const p = buildProgression('ii-v-i-major', 'C');
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((b) => chordAtBar(p, b).symbol)).toEqual([
      'Dm7', 'G7', 'Cmaj7', 'Cmaj7', 'Dm7', 'G7', 'Cmaj7', 'Cmaj7',
    ]);
  });
});

describe('chordMidi / bassMidi', () => {
  it('voicing cerrado dentro de la octava de C3', () => {
    const p = buildProgression('ii-v-i-major', 'C');
    expect(chordMidi(p.chords[2]!)).toEqual([48, 52, 55, 59]); // Cmaj7
    expect(chordMidi(p.chords[1]!)).toEqual([55, 59, 62, 65]); // G7
    expect(bassMidi(p.chords[1]!)).toBe(43); // G2
    expect(bassMidi(p.chords[2]!)).toBe(36); // C2
  });
});
