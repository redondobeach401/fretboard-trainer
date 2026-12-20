import './styles.css';
import {
  DEFAULT_FRETS,
  PRESET_TUNINGS,
  ROOT_NAMES,
  SCALES,
  STANDARD_TUNING,
  getScale,
  getScaleNotesOnFretboard,
  getTuning,
} from './theory';
import type { ScaleId } from './theory';
import { renderFretboard } from './ui/fretboard';
import type { LabelMode } from './ui/fretboard';
import { mountMetronome } from './ui/metronome';
import { mountExercise } from './ui/exercise';

const app = document.querySelector<HTMLDivElement>('#app');

function options(items: readonly { value: string; label: string }[]): string {
  return items.map((i) => `<option value="${i.value}">${i.label}</option>`).join('');
}

if (app) {
  app.innerHTML = `
    <main>
      <h1>Fretboard Trainer</h1>
      <form class="controls" aria-label="Opciones del diapasón">
        <label>Tónica <select name="root">${options(ROOT_NAMES.map((r) => ({ value: r, label: r })))}</select></label>
        <label>Escala <select name="scale">${options(SCALES.map((s) => ({ value: s.id, label: s.name })))}</select></label>
        <label>Afinación <select name="tuning">${options(PRESET_TUNINGS.map((t) => ({ value: t.id, label: t.name })))}</select></label>
        <label>Etiquetas
          <select name="labels">${options([
            { value: 'note', label: 'Notas' },
            { value: 'degree', label: 'Grados' },
            { value: 'none', label: 'Ninguna' },
          ])}</select>
        </label>
      </form>
      <div id="fretboard"></div>
      <div id="metronome"></div>
      <div id="exercise"></div>
    </main>
  `;

  const form = app.querySelector<HTMLFormElement>('.controls')!;
  const container = app.querySelector<HTMLDivElement>('#fretboard')!;

  const render = (): void => {
    const data = new FormData(form);
    const root = String(data.get('root'));
    const scale = getScale(String(data.get('scale')) as ScaleId);
    const tuning = getTuning(String(data.get('tuning'))) ?? STANDARD_TUNING;
    const notes = getScaleNotesOnFretboard(tuning, root, scale, DEFAULT_FRETS);
    container.replaceChildren(
      renderFretboard({
        strings: tuning.strings.length,
        frets: DEFAULT_FRETS,
        notes,
        labelMode: String(data.get('labels')) as LabelMode,
        title: `Diapasón: ${root} ${scale.name}, afinación ${tuning.name}`,
      }),
    );
  };

  form.addEventListener('change', render);
  render();
  const exercise = mountExercise(app.querySelector<HTMLDivElement>('#exercise')!, ({ root, scaleId }) => {
    (form.elements.namedItem('root') as HTMLSelectElement).value = root;
    (form.elements.namedItem('scale') as HTMLSelectElement).value = scaleId;
    render();
  });
  mountMetronome(app.querySelector<HTMLDivElement>('#metronome')!, exercise.hooks);
}
