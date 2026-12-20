import { playNotes } from '../audio';
import { clearEarStats, loadEarStats, saveEarStats } from '../storage';
import {
  accuracy,
  earItems,
  earStatKey,
  generateEarQuestion,
  getEarItem,
  isCorrect,
  recordAnswer,
} from '../theory';
import type { EarKind, EarQuestion, IntervalDirection } from '../theory';

/** Monta el entrenador de oído (intervalos y acordes) dentro de `root`. */
export interface EarPanel {
  /** Relee las estadísticas del storage (p. ej. tras importar una copia). */
  refresh(): void;
}

export function mountEar(root: HTMLElement): EarPanel {
  root.innerHTML = `
    <section class="ear" aria-label="Entrenador de oído">
      <h2>Entrenador de oído</h2>
      <div class="ear-controls">
        <label>Tipo
          <select name="kind">
            <option value="interval">Intervalos</option>
            <option value="chord">Acordes</option>
          </select>
        </label>
        <label name="direction-label">Dirección
          <select name="direction">
            <option value="ascending">Ascendente</option>
            <option value="descending">Descendente</option>
            <option value="harmonic">Armónico (a la vez)</option>
          </select>
        </label>
        <button type="button" name="play">Nueva pregunta</button>
        <button type="button" name="replay" disabled>Repetir</button>
      </div>
      <div class="ear-answers" role="group" aria-label="Respuestas"></div>
      <p class="ear-feedback" aria-live="polite"></p>
      <h3>Precisión por elemento</h3>
      <ul class="ear-stats"></ul>
      <button type="button" name="reset">Borrar estadísticas</button>
    </section>
  `;

  const $ = <T extends HTMLElement>(sel: string): T => root.querySelector<T>(sel)!;
  const kindSel = $<HTMLSelectElement>('[name=kind]');
  const dirSel = $<HTMLSelectElement>('[name=direction]');
  const dirLabel = $<HTMLElement>('[name=direction-label]');
  const play = $<HTMLButtonElement>('[name=play]');
  const replay = $<HTMLButtonElement>('[name=replay]');
  const answers = $<HTMLDivElement>('.ear-answers');
  const feedback = $<HTMLParagraphElement>('.ear-feedback');
  const statsEl = $<HTMLUListElement>('.ear-stats');

  let question: EarQuestion | null = null;
  let answered = false;
  let stats = loadEarStats();

  const kind = (): EarKind => kindSel.value as EarKind;

  const renderStats = (): void => {
    const k = kind();
    statsEl.replaceChildren(
      ...earItems(k).map((item) => {
        const tally = stats[earStatKey(k, item.id)];
        const acc = tally ? accuracy(tally) : null;
        const li = document.createElement('li');
        li.textContent =
          acc === null || !tally
            ? `${item.name}: sin datos`
            : `${item.name}: ${Math.round(acc * 100)} % (${tally.correct}/${tally.total})`;
        return li;
      }),
    );
  };

  const renderAnswers = (): void => {
    answers.replaceChildren(
      ...earItems(kind()).map((item) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = item.name;
        b.dataset.id = item.id;
        b.disabled = true;
        return b;
      }),
    );
    dirLabel.hidden = kind() !== 'interval';
    renderStats();
  };

  const sound = (): void => {
    if (question) void playNotes(question.notes, { simultaneous: question.simultaneous });
  };

  const ask = (): void => {
    question = generateEarQuestion(Math.random, {
      kind: kind(),
      direction: dirSel.value as IntervalDirection,
    });
    answered = false;
    feedback.textContent = 'Escucha y elige tu respuesta.';
    answers.querySelectorAll('button').forEach((b) => {
      b.disabled = false;
      b.classList.remove('correct', 'wrong');
    });
    replay.disabled = false;
    sound();
  };

  answers.addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest('button');
    if (!button || !question || answered) return;
    const id = button.dataset.id ?? '';
    answered = true;
    stats = recordAnswer(stats, question, id);
    saveEarStats(stats);
    const right = isCorrect(question, id);
    const correctName = getEarItem(question.kind, question.answerId)?.name ?? '';
    feedback.textContent = right ? '¡Correcto!' : `Incorrecto: era ${correctName}.`;
    button.classList.add(right ? 'correct' : 'wrong');
    if (!right) answers.querySelector(`[data-id="${question.answerId}"]`)?.classList.add('correct');
    renderStats();
  });

  kindSel.addEventListener('change', () => {
    question = null;
    feedback.textContent = '';
    replay.disabled = true;
    renderAnswers();
  });
  play.addEventListener('click', ask);
  replay.addEventListener('click', sound);
  $<HTMLButtonElement>('[name=reset]').addEventListener('click', () => {
    clearEarStats();
    stats = {};
    renderStats();
  });

  renderAnswers();
  return {
    refresh: () => {
      stats = loadEarStats();
      renderStats();
    },
  };
}
