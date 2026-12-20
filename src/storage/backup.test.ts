import { describe, expect, it } from 'vitest';
import {
  BACKUP_VERSION,
  backupFilename,
  buildBackup,
  importBackup,
  mergeEarStats,
  mergeSessions,
  parseBackup,
} from './backup';
import { EAR_STATS_KEY, loadEarStats } from './earStats';
import { MAX_SESSIONS, SESSIONS_KEY, loadSessions } from './sessions';
import type { Session } from './sessions';

function memoryStore(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => void (data[k] = v),
    removeItem: (k: string) => void delete data[k],
  };
}

const session = (n: number): Session => ({ startedAt: n, durationSec: 60, exercises: 3, bpm: 100 });

describe('backup', () => {
  it('nombra el fichero con la fecha', () => {
    expect(backupFilename(new Date('2026-12-20T10:00:00Z'))).toBe('fretboard-trainer-2026-12-20.json');
  });

  it('exporta y reimporta sin pérdida (ida y vuelta)', () => {
    const src = memoryStore({
      [SESSIONS_KEY]: JSON.stringify([session(1), session(2)]),
      [EAR_STATS_KEY]: JSON.stringify({ 'interval:m3': { correct: 2, total: 3 } }),
    });
    const text = JSON.stringify(buildBackup(new Date('2026-12-20T10:00:00Z'), src));
    const dst = memoryStore();
    expect(importBackup(text, dst)).toEqual({ ok: true, sessionsAdded: 2 });
    expect(loadSessions(dst)).toEqual([session(1), session(2)]);
    expect(loadEarStats(dst)).toEqual({ 'interval:m3': { correct: 2, total: 3 } });
  });

  it('importar dos veces el mismo fichero no duplica nada', () => {
    const src = memoryStore({
      [SESSIONS_KEY]: JSON.stringify([session(1)]),
      [EAR_STATS_KEY]: JSON.stringify({ 'chord:maj7': { correct: 1, total: 2 } }),
    });
    const text = JSON.stringify(buildBackup(new Date(), src));
    const dst = memoryStore();
    importBackup(text, dst);
    expect(importBackup(text, dst)).toEqual({ ok: true, sessionsAdded: 0 });
    expect(loadSessions(dst)).toHaveLength(1);
    expect(loadEarStats(dst)).toEqual({ 'chord:maj7': { correct: 1, total: 2 } });
  });

  it('fusiona con los datos locales existentes', () => {
    const dst = memoryStore({ [SESSIONS_KEY]: JSON.stringify([session(5)]) });
    const text = JSON.stringify({ app: 'fretboard-trainer', version: BACKUP_VERSION, sessions: [session(1), session(5)] });
    expect(importBackup(text, dst)).toEqual({ ok: true, sessionsAdded: 1 });
    expect(loadSessions(dst).map((s) => s.startedAt)).toEqual([1, 5]);
  });

  it.each([
    ['no es JSON', 'hola'],
    ['no es un objeto', '[1,2]'],
    ['otra app', JSON.stringify({ app: 'otra', version: 1 })],
    ['versión desconocida', JSON.stringify({ app: 'fretboard-trainer', version: 99 })],
  ])('rechaza un fichero inválido (%s) sin tocar los datos', (_n, text) => {
    const dst = memoryStore({ [SESSIONS_KEY]: JSON.stringify([session(1)]) });
    expect(parseBackup(text)).toBeNull();
    expect(importBackup(text, dst).ok).toBe(false);
    expect(loadSessions(dst)).toEqual([session(1)]);
  });

  it('descarta entradas corruptas dentro de un fichero válido', () => {
    const text = JSON.stringify({
      app: 'fretboard-trainer',
      version: 1,
      sessions: [session(1), { startedAt: 'x' }, null],
      earStats: { a: { correct: 5, total: 1 }, b: { correct: 1, total: 1 } },
    });
    const b = parseBackup(text)!;
    expect(b.sessions).toEqual([session(1)]);
    expect(b.earStats).toEqual({ b: { correct: 1, total: 1 } });
  });

  it('devuelve error (sin lanzar) si no hay storage', () => {
    const text = JSON.stringify({ app: 'fretboard-trainer', version: 1, sessions: [session(1)] });
    expect(importBackup(text, null).ok).toBe(false);
  });

  it('mergeSessions ordena, quita duplicados y respeta el máximo', () => {
    const many = Array.from({ length: MAX_SESSIONS }, (_, i) => session(i + 10));
    const merged = mergeSessions(many, [session(1), session(10)]);
    expect(merged).toHaveLength(MAX_SESSIONS);
    expect(merged[0]!.startedAt).toBe(10);
  });

  it('mergeEarStats conserva el contador con más intentos', () => {
    expect(
      mergeEarStats(
        { a: { correct: 1, total: 2 }, b: { correct: 1, total: 1 } },
        { a: { correct: 3, total: 4 }, c: { correct: 0, total: 1 } },
      ),
    ).toEqual({ a: { correct: 3, total: 4 }, b: { correct: 1, total: 1 }, c: { correct: 0, total: 1 } });
  });
});
