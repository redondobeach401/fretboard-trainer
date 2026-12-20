import {
  backupFilename,
  bpmSeries,
  buildBackup,
  currentStreak,
  formatDuration,
  importBackup,
  loadSessions,
  minutesPerDay,
  scaleLinear,
  summarizeSessions,
} from '../storage';

const SVG_NS = 'http://www.w3.org/2000/svg';
const W = 480;
const H = 160;
const PAD = { top: 12, right: 12, bottom: 24, left: 32 };

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
  text?: string,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (text !== undefined) el.textContent = text;
  return el;
}

function chart(label: string): SVGSVGElement {
  return svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label, class: 'chart' });
}

function axes(svg: SVGSVGElement, maxLabel: string): void {
  svg.append(
    svgEl('line', { x1: PAD.left, y1: H - PAD.bottom, x2: W - PAD.right, y2: H - PAD.bottom, class: 'chart-axis' }),
    svgEl('line', { x1: PAD.left, y1: PAD.top, x2: PAD.left, y2: H - PAD.bottom, class: 'chart-axis' }),
    svgEl('text', { x: PAD.left - 4, y: PAD.top + 4, class: 'chart-label', 'text-anchor': 'end' }, maxLabel),
    svgEl('text', { x: PAD.left - 4, y: H - PAD.bottom, class: 'chart-label', 'text-anchor': 'end' }, '0'),
  );
}

/** Barras de minutos practicados por día (últimos 14 días). */
function minutesChart(sessions: ReturnType<typeof loadSessions>): SVGSVGElement {
  const days = minutesPerDay(sessions, 14, Date.now());
  const max = Math.max(10, ...days.map((d) => d.minutes));
  const svg = chart('Minutos practicados por día, últimos 14 días');
  axes(svg, `${Math.ceil(max)}`);
  const slot = (W - PAD.left - PAD.right) / days.length;
  days.forEach((d, i) => {
    const h = scaleLinear(d.minutes, 0, max, 0, H - PAD.top - PAD.bottom);
    const x = PAD.left + i * slot + slot * 0.15;
    const bar = svgEl('rect', { x, y: H - PAD.bottom - h, width: slot * 0.7, height: h, class: 'chart-bar' });
    bar.append(svgEl('title', {}, `${d.date}: ${d.minutes.toFixed(1)} min`));
    svg.append(bar);
    if (i % 2 === (days.length - 1) % 2) {
      svg.append(
        svgEl('text', { x: x + slot * 0.35, y: H - 8, class: 'chart-label', 'text-anchor': 'middle' }, d.date.slice(8)),
      );
    }
  });
  return svg;
}

/** Línea del BPM final de las últimas sesiones. */
function bpmChart(sessions: ReturnType<typeof loadSessions>): SVGSVGElement {
  const series = bpmSeries(sessions, 20);
  const svg = chart('BPM al terminar las últimas sesiones');
  if (series.length === 0) return svg;
  const min = Math.min(...series);
  const max = Math.max(...series);
  axes(svg, `${max}`);
  const points = series.map((bpm, i) => ({
    x: scaleLinear(i, 0, Math.max(1, series.length - 1), PAD.left + 8, W - PAD.right - 8),
    y: scaleLinear(bpm, min, max, H - PAD.bottom - 8, PAD.top + 8),
    bpm,
  }));
  svg.append(svgEl('polyline', { points: points.map((p) => `${p.x},${p.y}`).join(' '), class: 'chart-line' }));
  for (const p of points) {
    const dot = svgEl('circle', { cx: p.x, cy: p.y, r: 3.5, class: 'chart-dot' });
    dot.append(svgEl('title', {}, `${p.bpm} BPM`));
    svg.append(dot);
  }
  return svg;
}

export interface DiaryPanel {
  refresh(): void;
}

/** Monta el diario de práctica: resumen, racha y gráficas a partir de las sesiones guardadas. */
export function mountDiary(root: HTMLElement, onImported: () => void = () => {}): DiaryPanel {
  root.innerHTML = `
    <section class="diary" aria-label="Diario de práctica">
      <h2>Diario de práctica</h2>
      <p class="diary-summary"></p>
      <div class="diary-charts"></div>
      <div class="diary-backup">
        <button type="button" name="export">Exportar diario (JSON)</button>
        <button type="button" name="import">Importar diario…</button>
        <input type="file" name="import-file" accept="application/json,.json" hidden />
        <span class="diary-backup-msg" role="status"></span>
      </div>
    </section>
  `;
  const summary = root.querySelector<HTMLParagraphElement>('.diary-summary')!;
  const charts = root.querySelector<HTMLDivElement>('.diary-charts')!;

  const msg = root.querySelector<HTMLSpanElement>('.diary-backup-msg')!;
  const fileInput = root.querySelector<HTMLInputElement>('[name=import-file]')!;

  root.querySelector<HTMLButtonElement>('[name=export]')!.addEventListener('click', () => {
    const now = new Date();
    const blob = new Blob([JSON.stringify(buildBackup(now), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFilename(now);
    a.click();
    URL.revokeObjectURL(url);
    msg.textContent = 'Diario exportado.';
  });

  root.querySelector<HTMLButtonElement>('[name=import]')!.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    file
      .text()
      .then((text) => {
        const result = importBackup(text);
        if (result.ok) {
          msg.textContent = `Importado: ${result.sessionsAdded} sesiones nuevas.`;
          refresh();
          onImported();
        } else {
          msg.textContent = result.error;
        }
      })
      .catch(() => {
        msg.textContent = 'No se pudo leer el fichero.';
      });
  });

  const refresh = (): void => {
    const sessions = loadSessions();
    if (sessions.length === 0) {
      summary.textContent = 'Todavía no hay datos: activa el modo ejercicio y practica para ver tu progreso.';
      charts.replaceChildren();
      return;
    }
    const sum = summarizeSessions(sessions);
    const streak = currentStreak(sessions, Date.now());
    summary.textContent = `Racha: ${streak} ${streak === 1 ? 'día' : 'días'} · Total: ${formatDuration(sum.totalSec)} en ${sum.count} sesiones`;
    const fig = (title: string, svg: SVGSVGElement): HTMLElement => {
      const f = document.createElement('figure');
      const cap = document.createElement('figcaption');
      cap.textContent = title;
      f.append(cap, svg);
      return f;
    };
    charts.replaceChildren(
      fig('Minutos por día (14 días)', minutesChart(sessions)),
      fig('BPM al terminar (últimas 20 sesiones)', bpmChart(sessions)),
    );
  };

  refresh();
  return { refresh };
}
