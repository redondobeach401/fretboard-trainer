import { describe, expect, it } from 'vitest';
import { BeatScheduler } from './scheduler';

function make(config = {}, lookahead = 0.1) {
  const s = new BeatScheduler({ bpm: 120, beatsPerBar: 4, speedTrainer: null, ...config }, lookahead);
  s.start(10, 0);
  return s;
}

describe('BeatScheduler', () => {
  it('emite pulsos exactos sin deriva (120 BPM = 0,5 s)', () => {
    const s = make();
    const times: number[] = [];
    for (let now = 10; now < 70; now += 0.025) {
      times.push(...s.advance(now).map((e) => e.time));
    }
    expect(times.length).toBeGreaterThan(100);
    times.forEach((t, i) => expect(t).toBeCloseTo(10 + i * 0.5, 9));
  });

  it('solo planifica dentro del lookahead', () => {
    const s = make();
    expect(s.advance(10)).toHaveLength(1);
    expect(s.advance(10.3)).toHaveLength(0);
    expect(s.advance(10.45)).toHaveLength(1);
  });

  it('acentúa el primer pulso y cuenta compases', () => {
    const s = make({ beatsPerBar: 3 });
    const events = s.advance(13);
    expect(events.slice(0, 7).map((e) => [e.bar, e.beat, e.accent])).toEqual([
      [0, 0, true], [0, 1, false], [0, 2, false],
      [1, 0, true], [1, 1, false], [1, 2, false],
      [2, 0, true],
    ]);
  });

  it('aplica cambios de BPM en el siguiente pulso', () => {
    const s = make();
    s.advance(10);
    s.config.bpm = 60;
    const events = s.advance(11.5);
    expect(events[0]?.time).toBeCloseTo(10.5, 9);
    expect(events[1]?.time).toBeCloseTo(11.5, 9);
  });

  it('aplica el speed trainer por compás', () => {
    const s = make({
      beatsPerBar: 2,
      speedTrainer: { startBpm: 60, targetBpm: 120, step: 60, barsPerStep: 1 },
    });
    const events = s.advance(14);
    expect(events.slice(0, 4).map((e) => e.bpm)).toEqual([60, 60, 120, 120]);
    expect(events.slice(0, 3).map((e) => e.time)).toEqual([10, 11, 12]);
  });
});
