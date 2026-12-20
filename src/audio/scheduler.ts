import { beatDuration, clampBpm } from './tempo';
import type { SpeedTrainer } from './tempo';
import { speedTrainerBpm } from './tempo';

export interface BeatEvent {
  /** Instante en la escala de `AudioContext.currentTime`. */
  time: number;
  /** Pulso dentro del compás, desde 0. */
  beat: number;
  /** Compás desde el inicio, desde 0. */
  bar: number;
  bpm: number;
  accent: boolean;
}

export interface SchedulerConfig {
  bpm: number;
  beatsPerBar: number;
  speedTrainer: SpeedTrainer | null;
}

/**
 * Planificador con lookahead: sin timers ni audio, solo aritmética de tiempos.
 * Quien lo use llama a `advance(now)` con frecuencia y programa cada evento
 * emitido en el reloj de audio.
 */
export class BeatScheduler {
  private nextTime = 0;
  private beat = 0;
  private bar = 0;
  readonly config: SchedulerConfig;
  private readonly lookahead: number;

  constructor(config: SchedulerConfig, lookahead = 0.1) {
    this.config = config;
    this.lookahead = lookahead;
  }

  start(now: number, delay = 0.05): void {
    this.nextTime = now + delay;
    this.beat = 0;
    this.bar = 0;
  }

  /** Emite todos los pulsos que caen antes de `now + lookahead`. */
  advance(now: number): BeatEvent[] {
    const events: BeatEvent[] = [];
    while (this.nextTime < now + this.lookahead) {
      const beatsPerBar = Math.max(1, Math.floor(this.config.beatsPerBar));
      if (this.beat >= beatsPerBar) {
        this.beat = 0;
        this.bar++;
      }
      const bpm = this.config.speedTrainer
        ? speedTrainerBpm(this.config.speedTrainer, this.bar)
        : clampBpm(this.config.bpm);
      events.push({ time: this.nextTime, beat: this.beat, bar: this.bar, bpm, accent: this.beat === 0 });
      this.nextTime += beatDuration(bpm);
      this.beat++;
    }
    return events;
  }
}
