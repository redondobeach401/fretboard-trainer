import { Metronome, MAX_BPM, MIN_BPM, clampBpm, tapTempo } from '../audio';
import type { BeatEvent, SpeedTrainer } from '../audio';

export interface MetronomeHooks {
  onStart?: () => void;
  onStop?: (bpm: number) => void;
  onBeat?: (event: BeatEvent) => void;
  /** Para programar audio extra en el reloj de audio (p. ej. la base). */
  onSchedule?: (ctx: AudioContext, event: BeatEvent) => void;
}

export interface MetronomeControl {
  setClick(enabled: boolean): void;
}

/** Monta el panel del metrónomo dentro de `root`. */
export function mountMetronome(root: HTMLElement, hooks: MetronomeHooks = {}): MetronomeControl {
  root.innerHTML = `
    <section class="metronome" aria-label="Metrónomo">
      <h2>Metrónomo</h2>
      <div class="metronome-main">
        <label>BPM
          <input type="number" name="bpm" min="${MIN_BPM}" max="${MAX_BPM}" value="100" />
        </label>
        <input type="range" name="bpm-range" min="${MIN_BPM}" max="${MAX_BPM}" value="100" aria-label="BPM" />
        <label>Pulsos por compás
          <input type="number" name="beats" min="1" max="12" value="4" />
        </label>
        <button type="button" name="tap">Tap</button>
        <button type="button" name="toggle" aria-pressed="false">Iniciar</button>
      </div>
      <div class="beats" aria-hidden="true"></div>
      <fieldset class="trainer">
        <legend><label><input type="checkbox" name="trainer" /> Speed trainer</label></legend>
        <label>Objetivo (BPM) <input type="number" name="target" min="${MIN_BPM}" max="${MAX_BPM}" value="140" /></label>
        <label>Subir <input type="number" name="step" min="1" max="50" value="5" /> BPM</label>
        <label>cada <input type="number" name="bars" min="1" max="64" value="4" /> compases</label>
        <output name="current"></output>
      </fieldset>
    </section>
  `;

  const $ = <T extends HTMLElement>(sel: string): T => root.querySelector<T>(sel)!;
  const bpmInput = $<HTMLInputElement>('[name=bpm]');
  const bpmRange = $<HTMLInputElement>('[name=bpm-range]');
  const beatsInput = $<HTMLInputElement>('[name=beats]');
  const toggle = $<HTMLButtonElement>('[name=toggle]');
  const tap = $<HTMLButtonElement>('[name=tap]');
  const trainerOn = $<HTMLInputElement>('[name=trainer]');
  const target = $<HTMLInputElement>('[name=target]');
  const step = $<HTMLInputElement>('[name=step]');
  const bars = $<HTMLInputElement>('[name=bars]');
  const current = $<HTMLOutputElement>('[name=current]');
  const beatsBox = $<HTMLDivElement>('.beats');

  const beatsPerBar = (): number => Math.min(12, Math.max(1, Math.floor(Number(beatsInput.value)) || 4));
  const trainer = (): SpeedTrainer | null =>
    trainerOn.checked
      ? {
          startBpm: clampBpm(Number(bpmInput.value)),
          targetBpm: clampBpm(Number(target.value)),
          step: Number(step.value) || 1,
          barsPerStep: Number(bars.value) || 1,
        }
      : null;

  let lastBpm = 100;
  const metronome = new Metronome(
    { bpm: 100, beatsPerBar: 4, speedTrainer: null },
    (event) => {
      beatsBox.querySelectorAll('.beat').forEach((el, i) => el.classList.toggle('on', i === event.beat));
      current.value = `${event.bpm} BPM`;
      lastBpm = event.bpm;
      hooks.onBeat?.(event);
    },
  );

  metronome.onSchedule = (ctx, event) => hooks.onSchedule?.(ctx, event);

  const drawBeats = (): void => {
    beatsBox.replaceChildren(
      ...Array.from({ length: beatsPerBar() }, (_, i) => {
        const el = document.createElement('span');
        el.className = i === 0 ? 'beat accent' : 'beat';
        return el;
      }),
    );
  };

  const sync = (): void => {
    metronome.update({ bpm: clampBpm(Number(bpmInput.value)), beatsPerBar: beatsPerBar(), speedTrainer: trainer() });
  };

  const setBpm = (bpm: number): void => {
    bpmInput.value = bpmRange.value = String(clampBpm(bpm));
    sync();
  };

  bpmInput.addEventListener('change', () => setBpm(Number(bpmInput.value)));
  bpmRange.addEventListener('input', () => setBpm(Number(bpmRange.value)));
  beatsInput.addEventListener('change', () => {
    drawBeats();
    sync();
  });
  for (const el of [trainerOn, target, step, bars]) el.addEventListener('change', sync);

  const taps: number[] = [];
  tap.addEventListener('click', () => {
    taps.push(performance.now());
    if (taps.length > 16) taps.shift();
    const bpm = tapTempo(taps);
    if (bpm !== null) setBpm(bpm);
  });

  toggle.addEventListener('click', async () => {
    if (metronome.running) {
      metronome.stop();
      hooks.onStop?.(lastBpm);
      beatsBox.querySelectorAll('.beat.on').forEach((el) => el.classList.remove('on'));
      current.value = '';
    } else {
      sync();
      await metronome.start();
      lastBpm = clampBpm(Number(bpmInput.value));
      if (metronome.running) hooks.onStart?.();
    }
    toggle.textContent = metronome.running ? 'Detener' : 'Iniciar';
    toggle.setAttribute('aria-pressed', String(metronome.running));
  });

  drawBeats();
  return {
    setClick: (enabled) => {
      metronome.clickEnabled = enabled;
    },
  };
}
