import { ROOT_NAMES, SCALES, getScale, nextExercise } from '../theory';
import type { Exercise, ScaleId } from '../theory';
import { clearSessions, formatDuration, loadSessions, saveSession, summarizeSessions } from '../storage';
import type { MetronomeHooks } from './metronome';

/** Sesiones más cortas que esto no se registran (segundos). */
const MIN_SESSION_SEC = 5;

export interface ExercisePanel {
  hooks: MetronomeHooks;
}

/**
 * Modo ejercicio: mientras suena el metrónomo, cambia la tónica y la escala
 * aleatoriamente cada N compases y registra la sesión al detenerlo.
 */
export function mountExercise(
  root: HTMLElement,
  show: (exercise: Exercise) => void,
  onHistoryChange: () => void = () => {},
): ExercisePanel {
  root.innerHTML = `
    <section class="exercise" aria-label="Modo ejercicio">
      <h2>Modo ejercicio</h2>
      <div class="exercise-controls">
        <label class="inline"><input type="checkbox" name="exercise" /> Activar (arranca con el metrónomo)</label>
        <label>Cambiar cada <input type="number" name="every" min="1" max="32" value="4" /> compases</label>
        <label>Escalas
          <select name="pool" multiple size="4" aria-label="Escalas del ejercicio">
            ${SCALES.map((s) => `<option value="${s.id}" selected>${s.name}</option>`).join('')}
          </select>
        </label>
      </div>
      <p class="exercise-current" aria-live="polite"></p>
      <h3>Sesiones</h3>
      <p class="exercise-summary"></p>
      <ul class="exercise-history"></ul>
      <button type="button" name="clear">Borrar historial</button>
    </section>
  `;

  const $ = <T extends HTMLElement>(sel: string): T => root.querySelector<T>(sel)!;
  const enabled = $<HTMLInputElement>('[name=exercise]');
  const every = $<HTMLInputElement>('[name=every]');
  const pool = $<HTMLSelectElement>('[name=pool]');
  const currentEl = $<HTMLParagraphElement>('.exercise-current');
  const summaryEl = $<HTMLParagraphElement>('.exercise-summary');
  const historyEl = $<HTMLUListElement>('.exercise-history');

  let current: Exercise | null = null;
  let startedAt = 0;
  let count = 0;
  let active = false;

  const next = (): void => {
    const scales = Array.from(pool.selectedOptions, (o) => o.value as ScaleId);
    const exercise = nextExercise(Math.random, { roots: ROOT_NAMES, scales }, current);
    if (!exercise) return;
    current = exercise;
    count++;
    show(exercise);
    currentEl.textContent = `Toca: ${exercise.root} ${getScale(exercise.scaleId).name}`;
  };

  const renderHistory = (): void => {
    const sessions = loadSessions();
    const sum = summarizeSessions(sessions);
    summaryEl.textContent = sum.count
      ? `${sum.count} sesiones · ${formatDuration(sum.totalSec)} · ${sum.totalExercises} ejercicios`
      : 'Aún no hay sesiones registradas.';
    historyEl.replaceChildren(
      ...sessions
        .slice(-5)
        .reverse()
        .map((s) => {
          const li = document.createElement('li');
          li.textContent = `${new Date(s.startedAt).toLocaleString('es-ES')} — ${formatDuration(s.durationSec)}, ${s.exercises} ejercicios, ${s.bpm} BPM`;
          return li;
        }),
    );
  };

  $<HTMLButtonElement>('[name=clear]').addEventListener('click', () => {
    clearSessions();
    renderHistory();
    onHistoryChange();
  });

  renderHistory();

  return {
    hooks: {
      onStart: () => {
        active = enabled.checked;
        if (!active) return;
        startedAt = Date.now();
        count = 0;
        current = null;
        next();
      },
      onBeat: (event) => {
        const n = Math.max(1, Math.floor(Number(every.value)) || 4);
        if (active && event.beat === 0 && event.bar > 0 && event.bar % n === 0) next();
      },
      onStop: (bpm) => {
        if (!active) return;
        active = false;
        currentEl.textContent = '';
        const durationSec = Math.round((Date.now() - startedAt) / 1000);
        if (durationSec >= MIN_SESSION_SEC) saveSession({ startedAt, durationSec, exercises: count, bpm });
        renderHistory();
        onHistoryChange();
      },
    },
  };
}
