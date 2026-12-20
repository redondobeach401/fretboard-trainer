import { beatsToSeconds, playBass, playChord } from '../audio';
import {
  PROGRESSIONS,
  ROOT_NAMES,
  bassMidi,
  buildProgression,
  chordAtBar,
  chordMidi,
  getScale,
} from '../theory';
import type { ProgressionId, ScaleSuggestion } from '../theory';
import type { MetronomeHooks } from './metronome';

export interface BackingPanel {
  hooks: MetronomeHooks;
  /** True si la base está activada: el modo ejercicio debe ceder el diapasón. */
  isEnabled(): boolean;
}

/**
 * Base para improvisar: toca acordes y bajo sincronizados con el metrónomo
 * y sugiere (y muestra en el diapasón) la escala de cada acorde.
 */
export function mountBacking(
  root: HTMLElement,
  show: (suggestion: ScaleSuggestion) => void,
  setClick: (enabled: boolean) => void,
): BackingPanel {
  root.innerHTML = `
    <section class="backing" aria-label="Base para improvisar">
      <h2>Base para improvisar</h2>
      <div class="backing-controls">
        <label class="inline"><input type="checkbox" name="backing" /> Activar (suena con el metrónomo)</label>
        <label>Progresión
          <select name="progression">${PROGRESSIONS.map((p) => `<option value="${p.id}">${p.name}</option>`).join('')}</select>
        </label>
        <label>Tonalidad
          <select name="key">${ROOT_NAMES.map((r) => `<option value="${r}">${r}</option>`).join('')}</select>
        </label>
        <label class="inline"><input type="checkbox" name="click" checked /> Mantener el clic</label>
      </div>
      <p class="backing-chord" aria-live="polite"></p>
      <p class="backing-suggest"></p>
    </section>
  `;

  const $ = <T extends HTMLElement>(sel: string): T => root.querySelector<T>(sel)!;
  const enabled = $<HTMLInputElement>('[name=backing]');
  const progressionSel = $<HTMLSelectElement>('[name=progression]');
  const keySel = $<HTMLSelectElement>('[name=key]');
  const clickBox = $<HTMLInputElement>('[name=click]');
  const chordEl = $<HTMLParagraphElement>('.backing-chord');
  const suggestEl = $<HTMLParagraphElement>('.backing-suggest');

  const progression = () => buildProgression(progressionSel.value as ProgressionId, keySel.value);
  const syncClick = (): void => setClick(!enabled.checked || clickBox.checked);
  enabled.addEventListener('change', syncClick);
  clickBox.addEventListener('change', syncClick);

  return {
    isEnabled: () => enabled.checked,
    hooks: {
      onSchedule: (ctx, event) => {
        if (!enabled.checked) return;
        const chord = chordAtBar(progression(), event.bar);
        const beats = 4;
        if (event.beat === 0) playChord(ctx, chordMidi(chord), event.time, beatsToSeconds(beats, event.bpm) * 0.95);
        if (event.beat % 2 === 0) playBass(ctx, bassMidi(chord), event.time, beatsToSeconds(2, event.bpm) * 0.9);
      },
      onBeat: (event) => {
        if (!enabled.checked || event.beat !== 0) return;
        const chord = chordAtBar(progression(), event.bar);
        chordEl.textContent = `Compás ${(event.bar % progression().totalBars) + 1}: ${chord.symbol}`;
        const [best] = chord.suggestions;
        suggestEl.textContent =
          'Escalas sugeridas: ' + chord.suggestions.map((s) => `${s.root} ${getScale(s.scaleId).name}`).join(' · ');
        if (best) show(best);
      },
      onStop: () => {
        chordEl.textContent = '';
        suggestEl.textContent = '';
      },
    },
  };
}
