import { describe, expect, it } from 'vitest';
import { bpmSeries, currentStreak, dayKey, minutesPerDay, scaleLinear } from './progress';
import type { Session } from './sessions';

// Fechas locales a mediodía: independientes de la zona horaria.
const at = (y: number, m: number, d: number, h = 12): number => new Date(y, m - 1, d, h).getTime();
const NOW = at(2026, 12, 20, 18);
const s = (startedAt: number, durationSec = 600, bpm = 100): Session => ({ startedAt, durationSec, exercises: 1, bpm });

describe('dayKey', () => {
  it('formatea la fecha local', () => {
    expect(dayKey(at(2026, 1, 5))).toBe('2026-01-05');
    expect(dayKey(at(2026, 12, 31, 23))).toBe('2026-12-31');
  });
});

describe('minutesPerDay', () => {
  it('agrupa por día y rellena huecos con 0', () => {
    const result = minutesPerDay([s(at(2026, 12, 20, 9), 600), s(at(2026, 12, 20, 20), 300), s(at(2026, 12, 18), 120)], 4, NOW);
    expect(result).toEqual([
      { date: '2026-12-17', minutes: 0 },
      { date: '2026-12-18', minutes: 2 },
      { date: '2026-12-19', minutes: 0 },
      { date: '2026-12-20', minutes: 15 },
    ]);
  });

  it('cruza límites de mes y año', () => {
    const r = minutesPerDay([], 3, at(2027, 1, 1));
    expect(r.map((d) => d.date)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
  });

  it('ignora sesiones fuera de la ventana y soporta 0 días', () => {
    expect(minutesPerDay([s(at(2020, 1, 1))], 2, NOW).every((d) => d.minutes === 0)).toBe(true);
    expect(minutesPerDay([], 0, NOW)).toEqual([]);
  });
});

describe('currentStreak', () => {
  it('cuenta días consecutivos terminando hoy', () => {
    expect(currentStreak([s(at(2026, 12, 20)), s(at(2026, 12, 19)), s(at(2026, 12, 18))], NOW)).toBe(3);
  });
  it('sigue viva si hoy no se ha practicado pero ayer sí', () => {
    expect(currentStreak([s(at(2026, 12, 19)), s(at(2026, 12, 18))], NOW)).toBe(2);
  });
  it('se rompe con un día en blanco', () => {
    expect(currentStreak([s(at(2026, 12, 20)), s(at(2026, 12, 18))], NOW)).toBe(1);
    expect(currentStreak([s(at(2026, 12, 17))], NOW)).toBe(0);
    expect(currentStreak([], NOW)).toBe(0);
  });
});

describe('bpmSeries', () => {
  it('ordena por fecha y limita', () => {
    const sessions = [s(3, 1, 130), s(1, 1, 100), s(2, 1, 120)];
    expect(bpmSeries(sessions, 2)).toEqual([120, 130]);
    expect(bpmSeries(sessions, 0)).toEqual([]);
  });
});

describe('scaleLinear', () => {
  it('interpola y maneja dominio degenerado', () => {
    expect(scaleLinear(5, 0, 10, 0, 100)).toBe(50);
    expect(scaleLinear(5, 5, 5, 0, 100)).toBe(50);
  });
});
