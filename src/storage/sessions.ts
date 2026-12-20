/**
 * Registro de sesiones de práctica en `localStorage`.
 * Convención: clave `fretboard-trainer:v1:sessions`; todo lo leído se valida
 * y ante cualquier fallo se devuelve el valor por defecto sin lanzar.
 */

export const SESSIONS_KEY = 'fretboard-trainer:v1:sessions';
export const MAX_SESSIONS = 500;

export interface Session {
  /** Inicio en ms desde epoch. */
  readonly startedAt: number;
  readonly durationSec: number;
  /** Ejercicios completados (escalas distintas mostradas). */
  readonly exercises: number;
  /** BPM al terminar. */
  readonly bpm: number;
}

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function defaultStore(): KeyValueStore | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  const ok = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;
  return ok(v.startedAt) && ok(v.durationSec) && ok(v.exercises) && ok(v.bpm);
}

/** Filtra un valor desconocido dejando solo las sesiones válidas. */
export function sanitizeSessions(value: unknown): Session[] {
  return Array.isArray(value) ? value.filter(isSession) : [];
}

export function loadSessions(store: KeyValueStore | null = defaultStore()): Session[] {
  try {
    const raw = store?.getItem(SESSIONS_KEY);
    if (!raw) return [];
    return sanitizeSessions(JSON.parse(raw));
  } catch {
    return [];
  }
}

/** Añade una sesión (conserva las últimas `MAX_SESSIONS`). Devuelve si se pudo guardar. */
export function saveSession(session: Session, store: KeyValueStore | null = defaultStore()): boolean {
  if (!store || !isSession(session)) return false;
  try {
    const sessions = [...loadSessions(store), session].slice(-MAX_SESSIONS);
    store.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    return true;
  } catch {
    return false;
  }
}

/** Sustituye todas las sesiones guardadas (conserva las últimas `MAX_SESSIONS`). */
export function saveSessions(sessions: readonly Session[], store: KeyValueStore | null = defaultStore()): boolean {
  if (!store) return false;
  try {
    store.setItem(SESSIONS_KEY, JSON.stringify(sanitizeSessions(sessions).slice(-MAX_SESSIONS)));
    return true;
  } catch {
    return false;
  }
}

export function clearSessions(store: KeyValueStore | null = defaultStore()): void {
  try {
    store?.removeItem(SESSIONS_KEY);
  } catch {
    // El storage nunca debe romper la app.
  }
}
