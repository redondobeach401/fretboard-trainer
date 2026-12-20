export const MIN_BPM = 30;
export const MAX_BPM = 300;

export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return MIN_BPM;
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));
}

/** Duración de una negra en segundos. */
export function beatDuration(bpm: number): number {
  return 60 / clampBpm(bpm);
}

/** Pulsaciones separadas por más de esto reinician el tap tempo (ms). */
export const TAP_RESET_MS = 2000;
const TAP_WINDOW = 8;

/**
 * BPM a partir de marcas de tiempo (ms) de pulsaciones consecutivas.
 * Usa solo las últimas pulsaciones tras el último hueco largo.
 * Devuelve `null` si hay menos de dos pulsaciones válidas.
 */
export function tapTempo(timestamps: readonly number[]): number | null {
  let start = 0;
  timestamps.forEach((t, i) => {
    const prev = timestamps[i - 1];
    if (prev !== undefined && t - prev > TAP_RESET_MS) start = i;
  });
  const taps = timestamps.slice(start).slice(-TAP_WINDOW);
  const first = taps[0];
  const last = taps[taps.length - 1];
  if (first === undefined || last === undefined || taps.length < 2) return null;
  const avg = (last - first) / (taps.length - 1);
  if (avg <= 0) return null;
  return clampBpm(60000 / avg);
}

export interface SpeedTrainer {
  startBpm: number;
  targetBpm: number;
  /** Incremento de BPM en cada escalón (>0). */
  step: number;
  /** Compases que se tocan antes de cada escalón (>=1). */
  barsPerStep: number;
}

/** BPM del compás `bar` (empezando en 0) bajo un speed trainer ascendente. */
export function speedTrainerBpm(cfg: SpeedTrainer, bar: number): number {
  const steps = Math.floor(Math.max(0, bar) / Math.max(1, cfg.barsPerStep));
  const raw = cfg.startBpm + steps * Math.max(1, cfg.step);
  return clampBpm(Math.min(raw, cfg.targetBpm));
}
