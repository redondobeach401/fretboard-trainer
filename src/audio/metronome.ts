import { BeatScheduler } from './scheduler';
import type { BeatEvent, SchedulerConfig } from './scheduler';

const PUMP_MS = 25;

/**
 * Metrónomo sobre Web Audio. El timing sale de `AudioContext.currentTime`:
 * un bucle de `setTimeout` solo despierta al planificador para rellenar el
 * lookahead; la precisión no depende de él.
 */
export class Metronome {
  private ctx: AudioContext | null = null;
  private scheduler: BeatScheduler;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly onBeat: (event: BeatEvent) => void;
  /** Se llama al planificar cada pulso, con el contexto de audio, para programar otros sonidos. */
  onSchedule: ((ctx: AudioContext, event: BeatEvent) => void) | null = null;
  /** Si es false, el pulso se planifica pero no suena el clic. */
  clickEnabled = true;

  constructor(config: SchedulerConfig, onBeat: (event: BeatEvent) => void = () => {}) {
    this.scheduler = new BeatScheduler(config);
    this.onBeat = onBeat;
  }

  get running(): boolean {
    return this.timer !== null;
  }

  update(patch: Partial<SchedulerConfig>): void {
    Object.assign(this.scheduler.config, patch);
  }

  async start(): Promise<void> {
    if (this.running) return;
    this.ctx ??= new AudioContext();
    await this.ctx.resume();
    this.scheduler.start(this.ctx.currentTime);
    this.pump();
  }

  stop(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private pump = (): void => {
    const ctx = this.ctx;
    if (!ctx) return;
    for (const event of this.scheduler.advance(ctx.currentTime)) {
      if (this.clickEnabled) this.click(ctx, event);
      this.onSchedule?.(ctx, event);
      this.notify(ctx, event);
    }
    this.timer = setTimeout(this.pump, PUMP_MS);
  };

  private click(ctx: AudioContext, { time, accent }: BeatEvent): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = accent ? 1600 : 1000;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(accent ? 1 : 0.6, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.06);
  }

  /** Avisa a la UI en el instante audible, no cuando se programó. */
  private notify(ctx: AudioContext, event: BeatEvent): void {
    const delay = Math.max(0, (event.time - ctx.currentTime) * 1000);
    setTimeout(() => {
      if (this.running) this.onBeat(event);
    }, delay);
  }
}
