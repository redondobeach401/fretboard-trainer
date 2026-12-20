import { describe, expect, it } from 'vitest';
import { beatDuration, clampBpm, speedTrainerBpm, tapTempo } from './tempo';

describe('clampBpm / beatDuration', () => {
  it('limita a 30–300 y redondea', () => {
    expect(clampBpm(10)).toBe(30);
    expect(clampBpm(999)).toBe(300);
    expect(clampBpm(120.4)).toBe(120);
    expect(clampBpm(NaN)).toBe(30);
  });
  it('calcula la duración de la negra', () => {
    expect(beatDuration(120)).toBe(0.5);
    expect(beatDuration(60)).toBe(1);
  });
});

describe('tapTempo', () => {
  it('necesita al menos dos pulsaciones', () => {
    expect(tapTempo([])).toBeNull();
    expect(tapTempo([1000])).toBeNull();
  });
  it('calcula BPM a partir del intervalo medio', () => {
    expect(tapTempo([0, 500, 1000, 1500])).toBe(120);
  });
  it('reinicia tras un hueco largo', () => {
    expect(tapTempo([0, 500, 10000, 10600])).toBe(100);
    expect(tapTempo([0, 500, 10000])).toBeNull();
  });
  it('solo usa las últimas pulsaciones', () => {
    const slow = [0, 1000, 2000, 3000];
    const fast = [3250, 3500, 3750, 4000, 4250, 4500, 4750, 5000];
    expect(tapTempo([...slow, ...fast])).toBe(240);
  });
});

describe('speedTrainerBpm', () => {
  const cfg = { startBpm: 80, targetBpm: 100, step: 5, barsPerStep: 2 };
  it('sube un escalón cada N compases', () => {
    expect(speedTrainerBpm(cfg, 0)).toBe(80);
    expect(speedTrainerBpm(cfg, 1)).toBe(80);
    expect(speedTrainerBpm(cfg, 2)).toBe(85);
    expect(speedTrainerBpm(cfg, 5)).toBe(90);
  });
  it('no supera el objetivo', () => {
    expect(speedTrainerBpm(cfg, 100)).toBe(100);
  });
});
