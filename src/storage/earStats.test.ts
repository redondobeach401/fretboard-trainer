import { describe, expect, it } from 'vitest';
import { EAR_STATS_KEY, clearEarStats, loadEarStats, saveEarStats } from './earStats';

function memoryStore(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => void (data[k] = v),
    removeItem: (k: string) => void delete data[k],
  };
}

describe('ear stats storage', () => {
  it('usa la clave versionada', () => {
    expect(EAR_STATS_KEY).toBe('fretboard-trainer:v1:ear-stats');
  });

  it('guarda y recupera', () => {
    const store = memoryStore();
    const stats = { 'interval:m3': { correct: 2, total: 3 } };
    expect(saveEarStats(stats, store)).toBe(true);
    expect(loadEarStats(store)).toEqual(stats);
  });

  it('valida: datos corruptos o incoherentes dan el valor por defecto', () => {
    expect(loadEarStats(memoryStore())).toEqual({});
    expect(loadEarStats(memoryStore({ [EAR_STATS_KEY]: 'nope' }))).toEqual({});
    expect(loadEarStats(memoryStore({ [EAR_STATS_KEY]: '[1,2]' }))).toEqual({});
    const mixed = JSON.stringify({
      ok: { correct: 1, total: 2 },
      more: { correct: 3, total: 2 },
      neg: { correct: -1, total: 2 },
      str: { correct: '1', total: 2 },
      nil: null,
    });
    expect(loadEarStats(memoryStore({ [EAR_STATS_KEY]: mixed }))).toEqual({ ok: { correct: 1, total: 2 } });
  });

  it('nunca lanza', () => {
    const broken = {
      getItem: () => { throw new Error('x'); },
      setItem: () => { throw new Error('x'); },
      removeItem: () => { throw new Error('x'); },
    };
    expect(loadEarStats(broken)).toEqual({});
    expect(saveEarStats({}, broken)).toBe(false);
    expect(() => clearEarStats(broken)).not.toThrow();
    expect(saveEarStats({}, null)).toBe(false);
  });

  it('clearEarStats borra', () => {
    const store = memoryStore();
    saveEarStats({ a: { correct: 1, total: 1 } }, store);
    clearEarStats(store);
    expect(loadEarStats(store)).toEqual({});
  });
});
