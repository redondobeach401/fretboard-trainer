import { detectPitch } from '../audio';
import { PRESET_TUNINGS, STANDARD_TUNING, getTuning, isInTune, nearestString } from '../theory';

const FFT_SIZE = 4096;

/** Monta el afinador por micrófono dentro de `root`. */
export function mountTuner(root: HTMLElement): void {
  root.innerHTML = `
    <section class="tuner" aria-label="Afinador">
      <h2>Afinador</h2>
      <div class="tuner-controls">
        <label>Afinación
          <select name="tuning">${PRESET_TUNINGS.map((t) => `<option value="${t.id}">${t.name}</option>`).join('')}</select>
        </label>
        <button type="button" name="toggle" aria-pressed="false">Activar micrófono</button>
      </div>
      <div class="tuner-display" aria-live="off">
        <div class="tuner-note">–</div>
        <div class="tuner-meter" role="meter" aria-label="Desafinación en cents" aria-valuemin="-50" aria-valuemax="50" aria-valuenow="0">
          <div class="tuner-center"></div>
          <div class="tuner-needle"></div>
        </div>
        <div class="tuner-cents"></div>
      </div>
      <p class="tuner-status" aria-live="polite"></p>
    </section>
  `;

  const $ = <T extends HTMLElement>(sel: string): T => root.querySelector<T>(sel)!;
  const toggle = $<HTMLButtonElement>('[name=toggle]');
  const tuningSel = $<HTMLSelectElement>('[name=tuning]');
  const noteEl = $<HTMLDivElement>('.tuner-note');
  const meter = $<HTMLDivElement>('.tuner-meter');
  const needle = $<HTMLDivElement>('.tuner-needle');
  const centsEl = $<HTMLDivElement>('.tuner-cents');
  const status = $<HTMLParagraphElement>('.tuner-status');

  let ctx: AudioContext | null = null;
  let stream: MediaStream | null = null;
  let frame = 0;
  let recent: number[] = [];

  const clearDisplay = (): void => {
    noteEl.textContent = '–';
    noteEl.classList.remove('in-tune');
    centsEl.textContent = '';
    needle.style.left = '50%';
    meter.setAttribute('aria-valuenow', '0');
  };

  const show = (frequency: number): void => {
    // Mediana de las últimas lecturas: evita saltos por lecturas sueltas.
    recent = [...recent, frequency].slice(-5);
    const sorted = [...recent].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)] as number;
    const tuning = getTuning(tuningSel.value) ?? STANDARD_TUNING;
    const match = nearestString(tuning, median);
    if (!match) return;
    const cents = Math.max(-50, Math.min(50, match.cents));
    noteEl.textContent = match.targetName;
    noteEl.classList.toggle('in-tune', isInTune(match.cents));
    centsEl.textContent = `${match.cents > 0 ? '+' : ''}${Math.round(match.cents)} cents · ${median.toFixed(1)} Hz`;
    needle.style.left = `${50 + cents}%`;
    meter.setAttribute('aria-valuenow', String(Math.round(cents)));
  };

  const stop = (): void => {
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach((t) => t.stop());
    void ctx?.close();
    ctx = null;
    stream = null;
    recent = [];
    clearDisplay();
    toggle.textContent = 'Activar micrófono';
    toggle.setAttribute('aria-pressed', 'false');
  };

  const start = async (): Promise<void> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      status.textContent = 'Tu navegador no permite acceder al micrófono.';
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch {
      status.textContent = 'No se pudo acceder al micrófono. Revisa los permisos del navegador.';
      return;
    }
    status.textContent = 'Toca una cuerda al aire.';
    ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = FFT_SIZE;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buffer = new Float32Array(analyser.fftSize);
    const sampleRate = ctx.sampleRate;

    const loop = (): void => {
      analyser.getFloatTimeDomainData(buffer);
      const frequency = detectPitch(buffer, sampleRate);
      if (frequency !== null) show(frequency);
      else if (recent.length > 0) {
        recent = recent.slice(1);
        if (recent.length === 0) clearDisplay();
      }
      frame = requestAnimationFrame(loop);
    };
    loop();
    toggle.textContent = 'Detener micrófono';
    toggle.setAttribute('aria-pressed', 'true');
  };

  toggle.addEventListener('click', () => {
    if (ctx) {
      stop();
      status.textContent = '';
    } else {
      void start();
    }
  });
}
