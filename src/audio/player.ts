import { midiToFrequency } from '../theory';

let sharedCtx: AudioContext | null = null;

async function getContext(): Promise<AudioContext> {
  sharedCtx ??= new AudioContext();
  await sharedCtx.resume();
  return sharedCtx;
}

/**
 * Toca notas MIDI de forma melódica (una tras otra) o simultánea.
 * Devuelve la duración total en segundos.
 */
export async function playNotes(
  midi: readonly number[],
  { simultaneous = false, noteDuration = 0.7, gap = 0.55 } = {},
): Promise<number> {
  const ctx = await getContext();
  const start = ctx.currentTime + 0.05;
  midi.forEach((note, i) => {
    const t = simultaneous ? start : start + i * gap;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = midiToFrequency(note);
    const peak = simultaneous ? 0.5 / midi.length : 0.4;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + noteDuration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + noteDuration + 0.02);
  });
  return simultaneous ? noteDuration : (midi.length - 1) * gap + noteDuration;
}
