import type { Session } from './sessions';

export interface SessionSummary {
  readonly count: number;
  readonly totalSec: number;
  readonly totalExercises: number;
}

export function summarizeSessions(sessions: readonly Session[]): SessionSummary {
  return sessions.reduce<SessionSummary>(
    (acc, s) => ({
      count: acc.count + 1,
      totalSec: acc.totalSec + s.durationSec,
      totalExercises: acc.totalExercises + s.exercises,
    }),
    { count: 0, totalSec: 0, totalExercises: 0 },
  );
}

/** 3725 → "1 h 02 min"; 125 → "2 min 05 s"; 40 → "40 s". */
export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number): string => String(n).padStart(2, '0');
  if (h > 0) return `${h} h ${pad(m)} min`;
  if (m > 0) return `${m} min ${pad(sec)} s`;
  return `${sec} s`;
}
