import { describe, expect, it } from 'vitest';
import { detectPitch } from './pitch';

const RATE = 44100;
const SIZE = 4096;

function wave(freq: number, harmonics = [1], amp = 0.5): Float32Array {
  const out = new Float32Array(SIZE);
  for (let i = 0; i < SIZE; i++) {
    harmonics.forEach((h, k) => {
      out[i] = (out[i] as number) + (amp / (k + 1)) * Math.sin((2 * Math.PI * freq * h * i) / RATE);
    });
  }
  return out;
}

describe('detectPitch (YIN)', () => {
  it.each([82.41, 110, 146.83, 196, 246.94, 329.63, 440])('detecta %d Hz en una senoide', (f) => {
    const detected = detectPitch(wave(f), RATE);
    expect(detected).not.toBeNull();
    expect(Math.abs(1200 * Math.log2((detected as number) / f))).toBeLessThan(3);
  });

  it('detecta la fundamental con armónicos (timbre de cuerda)', () => {
    const f = 110;
    const detected = detectPitch(wave(f, [1, 2, 3, 4]), RATE);
    expect(Math.abs(1200 * Math.log2((detected as number) / f))).toBeLessThan(3);
  });

  it('devuelve null con silencio', () => {
    expect(detectPitch(new Float32Array(SIZE), RATE)).toBeNull();
  });

  it('devuelve null con señal muy débil', () => {
    expect(detectPitch(wave(220, [1], 0.001), RATE)).toBeNull();
  });

  it('devuelve null con ruido', () => {
    let seed = 1;
    const noise = new Float32Array(SIZE).map(() => {
      seed = (seed * 16807) % 2147483647;
      return (seed / 2147483647 - 0.5) * 0.6;
    });
    expect(detectPitch(noise, RATE)).toBeNull();
  });

  it('devuelve null con un buffer demasiado corto', () => {
    expect(detectPitch(new Float32Array(64).fill(0.5), RATE)).toBeNull();
  });
});
