import { beatDuration } from './tempo';

const midiToHz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

function tone(
  ctx: AudioContext,
  freq: number,
  start: number,
  duration: number,
  peak: number,
  type: OscillatorType,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** Acorde sostenido durante `bars` compases a partir de `start`. */
export function playChord(ctx: AudioContext, midi: readonly number[], start: number, duration: number): void {
  for (const note of midi) tone(ctx, midiToHz(note), start, duration, 0.12, 'triangle');
}

export function playBass(ctx: AudioContext, midi: number, start: number, duration: number): void {
  tone(ctx, midiToHz(midi), start, duration, 0.35, 'sine');
}

/** Duración en segundos de `beats` pulsos a `bpm`. */
export function beatsToSeconds(beats: number, bpm: number): number {
  return beats * beatDuration(bpm);
}
