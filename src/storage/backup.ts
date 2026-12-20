/**
 * Copia de seguridad del diario en JSON (exportar / importar).
 * Mismo criterio que el resto del storage: todo lo importado se valida y los
 * fallos se devuelven como resultado, sin lanzar excepciones.
 */
import type { EarStats } from '../theory';
import { loadEarStats, sanitizeEarStats, saveEarStats } from './earStats';
import { MAX_SESSIONS, loadSessions, sanitizeSessions, saveSessions } from './sessions';
import type { Session } from './sessions';

export const BACKUP_APP = 'fretboard-trainer';
export const BACKUP_VERSION = 1;

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface Backup {
  readonly app: typeof BACKUP_APP;
  readonly version: typeof BACKUP_VERSION;
  /** ISO 8601. */
  readonly exportedAt: string;
  readonly sessions: Session[];
  readonly earStats: EarStats;
}

export type ImportResult =
  | { readonly ok: true; readonly sessionsAdded: number }
  | { readonly ok: false; readonly error: string };

export function buildBackup(now: Date = new Date(), store?: KeyValueStore | null): Backup {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    sessions: loadSessions(store),
    earStats: loadEarStats(store),
  };
}

/** `fretboard-trainer-AAAA-MM-DD.json` */
export function backupFilename(now: Date = new Date()): string {
  return `${BACKUP_APP}-${now.toISOString().slice(0, 10)}.json`;
}

/** Valida un texto como copia de seguridad; `null` si no lo es o la versión no se conoce. */
export function parseBackup(text: string): Backup | null {
  try {
    const v: unknown = JSON.parse(text);
    if (typeof v !== 'object' || v === null) return null;
    const o = v as Record<string, unknown>;
    if (o.app !== BACKUP_APP || o.version !== BACKUP_VERSION) return null;
    return {
      app: BACKUP_APP,
      version: BACKUP_VERSION,
      exportedAt: typeof o.exportedAt === 'string' ? o.exportedAt : '',
      sessions: sanitizeSessions(o.sessions),
      earStats: sanitizeEarStats(o.earStats),
    };
  } catch {
    return null;
  }
}

/** Une sesiones sin duplicar (misma `startedAt`), ordenadas y limitadas a `MAX_SESSIONS`. */
export function mergeSessions(a: readonly Session[], b: readonly Session[]): Session[] {
  const byStart = new Map<number, Session>();
  for (const s of [...a, ...b]) if (!byStart.has(s.startedAt)) byStart.set(s.startedAt, s);
  return [...byStart.values()].sort((x, y) => x.startedAt - y.startedAt).slice(-MAX_SESSIONS);
}

/**
 * Une estadísticas de oído: por cada elemento conserva el contador con más intentos.
 * No se suman, para que importar dos veces el mismo fichero no duplique aciertos.
 */
export function mergeEarStats(a: EarStats, b: EarStats): EarStats {
  const result: Record<string, { correct: number; total: number }> = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[key];
    const y = b[key];
    result[key] = !x ? y! : !y ? x : y.total > x.total ? y : x;
  }
  return result;
}

/** Importa un texto JSON fusionándolo con los datos locales. */
export function importBackup(text: string, store?: KeyValueStore | null): ImportResult {
  const backup = parseBackup(text);
  if (!backup) return { ok: false, error: 'El fichero no es una copia de seguridad válida de Fretboard Trainer.' };
  const current = loadSessions(store);
  const sessions = mergeSessions(current, backup.sessions);
  const earStats = mergeEarStats(loadEarStats(store), backup.earStats);
  if (!saveSessions(sessions, store)) return { ok: false, error: 'No se pudo guardar en el almacenamiento del navegador.' };
  if (!saveEarStats(earStats, store)) return { ok: false, error: 'No se pudieron guardar las estadísticas de oído.' };
  return { ok: true, sessionsAdded: Math.max(0, sessions.length - current.length) };
}
