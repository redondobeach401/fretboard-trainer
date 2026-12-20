import { beforeEach, describe, expect, it } from 'vitest';
import { MAX_SESSIONS, SESSIONS_KEY, clearSessions, loadSessions, saveSession } from './sessions';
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

describe('sessions storage', () => {
  let store: ReturnType<typeof memoryStore>;
  beforeEach(() => {
    store = memoryStore();
  });

  it('usa la clave versionada de la convención', () => {
    expect(SESSIONS_KEY).toBe('fretboard-trainer:v1:sessions');
  });

  it('devuelve [] si no hay datos', () => {
    expect(loadSessions(store)).toEqual([]);
  });

  it('guarda y recupera sesiones', () => {
    expect(saveSession(session(1), store)).toBe(true);
    saveSession(session(2), store);
    expect(loadSessions(store)).toEqual([session(1), session(2)]);
  });

  it('devuelve [] con JSON corrupto o de forma incorrecta', () => {
    store.data[SESSIONS_KEY] = '{no json';
    expect(loadSessions(store)).toEqual([]);
    store.data[SESSIONS_KEY] = '{"a":1}';
    expect(loadSessions(store)).toEqual([]);
  });

  it('descarta entradas inválidas y conserva las válidas', () => {
    store.data[SESSIONS_KEY] = JSON.stringify([session(1), { startedAt: 'x' }, null, { ...session(2), bpm: -5 }]);
    expect(loadSessions(store)).toEqual([session(1)]);
  });

  it('rechaza guardar sesiones inválidas', () => {
    expect(saveSession({ ...session(1), durationSec: NaN }, store)).toBe(false);
    expect(store.data[SESSIONS_KEY]).toBeUndefined();
  });

  it('limita el historial', () => {
    for (let i = 0; i < MAX_SESSIONS + 5; i++) saveSession(session(i), store);
    const all = loadSessions(store);
    expect(all).toHaveLength(MAX_SESSIONS);
    expect(all[all.length - 1]).toEqual(session(MAX_SESSIONS + 4));
  });

  it('no lanza si el storage falla o no existe', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    };
    expect(loadSessions(broken)).toEqual([]);
    expect(saveSession(session(1), broken)).toBe(false);
    expect(() => clearSessions(broken)).not.toThrow();
    expect(loadSessions(null)).toEqual([]);
    expect(saveSession(session(1), null)).toBe(false);
  });

  it('clearSessions borra el historial', () => {
    saveSession(session(1), store);
    clearSessions(store);
    expect(loadSessions(store)).toEqual([]);
  });
});
