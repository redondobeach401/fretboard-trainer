import type { EarStats } from '../theory';

/** Estadísticas del entrenador de oído. Misma política de errores que `sessions`. */
export const EAR_STATS_KEY = 'fretboard-trainer:v1:ear-stats';

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function defaultStore(): KeyValueStore | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function isTally(value: unknown): value is { correct: number; total: number } {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    Number.isInteger(v.correct) &&
    Number.isInteger(v.total) &&
    (v.correct as number) >= 0 &&
    (v.correct as number) <= (v.total as number)
  );
}

/** Filtra un valor desconocido dejando solo los contadores válidos. */
export function sanitizeEarStats(parsed: unknown): EarStats {
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
  const result: Record<string, { correct: number; total: number }> = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (isTally(value)) result[key] = { correct: value.correct, total: value.total };
  }
  return result;
}

export function loadEarStats(store: KeyValueStore | null = defaultStore()): EarStats {
  try {
    const raw = store?.getItem(EAR_STATS_KEY);
    if (!raw) return {};
    return sanitizeEarStats(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function saveEarStats(stats: EarStats, store: KeyValueStore | null = defaultStore()): boolean {
  if (!store) return false;
  try {
    store.setItem(EAR_STATS_KEY, JSON.stringify(stats));
    return true;
  } catch {
    return false;
  }
}

export function clearEarStats(store: KeyValueStore | null = defaultStore()): void {
  try {
    store?.removeItem(EAR_STATS_KEY);
  } catch {
    // El storage nunca debe romper la app.
  }
}
