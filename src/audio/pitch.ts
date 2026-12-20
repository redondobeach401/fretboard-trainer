/**
 * Detección de frecuencia fundamental con el algoritmo YIN (de Cheveigné &
 * Kawahara, 2002). Opera sobre un buffer de muestras: sin DOM ni Web Audio,
 * por lo que se prueba con ondas sintéticas.
 */

export interface PitchOptions {
  /** Umbral de la diferencia normalizada: menor = más estricto. */
  threshold?: number;
  minFrequency?: number;
  maxFrequency?: number;
  /** RMS mínimo para considerar que hay señal. */
  minRms?: number;
}

/** Devuelve la frecuencia en Hz o `null` si no hay un tono claro. */
export function detectPitch(
  samples: Float32Array,
  sampleRate: number,
  { threshold = 0.12, minFrequency = 60, maxFrequency = 1200, minRms = 0.01 }: PitchOptions = {},
): number | null {
  let energy = 0;
  for (const s of samples) energy += s * s;
  if (Math.sqrt(energy / samples.length) < minRms) return null;

  const minLag = Math.max(2, Math.floor(sampleRate / maxFrequency));
  const maxLag = Math.min(Math.floor(sampleRate / minFrequency), Math.floor(samples.length / 2) - 1);
  if (maxLag <= minLag) return null;

  // Función de diferencia y su normalización acumulada (CMNDF).
  const diff = new Float32Array(maxLag + 1);
  for (let tau = 1; tau <= maxLag; tau++) {
    let sum = 0;
    for (let i = 0; i < maxLag; i++) {
      const d = (samples[i] as number) - (samples[i + tau] as number);
      sum += d * d;
    }
    diff[tau] = sum;
  }
  const cmndf = new Float32Array(maxLag + 1);
  cmndf[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= maxLag; tau++) {
    running += diff[tau] as number;
    cmndf[tau] = running === 0 ? 1 : ((diff[tau] as number) * tau) / running;
  }

  // Primer mínimo por debajo del umbral.
  let tau = -1;
  for (let t = minLag; t <= maxLag; t++) {
    if ((cmndf[t] as number) < threshold) {
      while (t + 1 <= maxLag && (cmndf[t + 1] as number) < (cmndf[t] as number)) t++;
      tau = t;
      break;
    }
  }
  if (tau === -1) return null;

  // Interpolación parabólica para precisión por debajo de una muestra.
  const prev = cmndf[tau - 1] as number;
  const cur = cmndf[tau] as number;
  const next = tau + 1 <= maxLag ? (cmndf[tau + 1] as number) : cur;
  const denom = prev - 2 * cur + next;
  const refined = denom === 0 ? tau : tau + (prev - next) / (2 * denom);
  return sampleRate / refined;
}
