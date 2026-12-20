import type { Session } from './sessions';

/** Fecha local `YYYY-MM-DD` de una marca de tiempo. */
export function dayKey(timestamp: number): string {
  const d = new Date(timestamp);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export interface DayTotal {
  readonly date: string;
  readonly minutes: number;
}

/** Minutos practicados en cada uno de los últimos `days` días (el último es hoy). */
export function minutesPerDay(sessions: readonly Session[], days: number, now: number): DayTotal[] {
  const totals = new Map<string, number>();
  for (const s of sessions) {
    const key = dayKey(s.startedAt);
    totals.set(key, (totals.get(key) ?? 0) + s.durationSec / 60);
  }
  const today = new Date(now);
  return Array.from({ length: Math.max(0, days) }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1 - i), 12);
    const date = dayKey(d.getTime());
    return { date, minutes: totals.get(date) ?? 0 };
  });
}

/**
 * Días consecutivos con práctica. Si hoy aún no se ha practicado, la racha
 * sigue viva y se cuenta desde ayer.
 */
export function currentStreak(sessions: readonly Session[], now: number): number {
  const days = new Set(sessions.map((s) => dayKey(s.startedAt)));
  const today = new Date(now);
  const at = (offset: number): string =>
    dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset, 12).getTime());
  let offset = days.has(at(0)) ? 0 : 1;
  let streak = 0;
  while (days.has(at(offset))) {
    streak++;
    offset++;
  }
  return streak;
}

/** BPM final de las últimas `count` sesiones, de más antigua a más reciente. */
export function bpmSeries(sessions: readonly Session[], count: number): number[] {
  const sorted = [...sessions].sort((a, b) => a.startedAt - b.startedAt);
  return sorted.slice(Math.max(0, sorted.length - Math.max(0, count))).map((s) => s.bpm);
}

/** Escala un valor al rango de píxeles [from, to]; con dominio vacío devuelve el punto medio. */
export function scaleLinear(value: number, min: number, max: number, from: number, to: number): number {
  if (max === min) return (from + to) / 2;
  return from + ((value - min) / (max - min)) * (to - from);
}
