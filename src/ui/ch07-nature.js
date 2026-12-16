import { createChart, niceTicks } from './chart.js';
import { element } from './chapter-views.js';
import { beamLines, RANGE_TOP } from '../chapters/ch07.js';
import { formatList, formatNumber } from '../i18n/format.js';
import { formatTimes } from './predict-axis.js';
import { drawCurves } from './details/curve-draw.js';
import { natureHeight, sameCurve } from './nature-rules.js';
import { gapParts, holdsParts } from './verdict-parts.js';
import { verdictLabel } from './stamp.js';
import { drawHistorical, historicalLegends, historicalPoints } from './historical.js';

function hasMark(ghost) {
  return typeof ghost?.mark?.value === 'number';
}

function hasOtherGhost(chosen, ghost) {
  return Boolean(ghost) && !hasMark(ghost) && !sameCurve(chosen, ghost);
}

function setBeamLines(chart, chapter, formula, voltages, id, curveClass) {
  beamLines(chapter, formula, voltages).forEach(({ x }, i) => {
    chart.setCurve(`${id}-${i}`, [{ x, y: 0 }, { x, y: RANGE_TOP }], curveClass);
  });
}

function setGhost(chart, chapter, chosen, ghost, voltages) {
  if (hasMark(ghost)) {
    const { value } = ghost.mark;
    chart.setCurve(
      'ghost',
      [
        { x: value, y: 0 },
        { x: value, y: RANGE_TOP },
      ],
      'curve-ghost mark',
    );
  } else if (hasOtherGhost(chosen, ghost)) {
    setBeamLines(chart, chapter, ghost.formula, voltages, 'ghost', 'curve-ghost');
  }
}

export function collectorChart({
  doc,
  t,
  chapter,
  chosen,
  ghost,
  voltages = chapter.experiment.run.voltages,
}) {
  const lang = doc.documentElement.lang;
  const x = chapter.experiment.collectorDeg;
  const chart = createChart({
    doc,
    x,
    y: [0, RANGE_TOP],
    labels: { x: t('ch07.axisX'), y: t('ch07.axisY') },
    ticks: {
      x: niceTicks(x[0], x[1], 10).map((value) => ({ value, label: formatNumber(lang, value) })),
      y: [],
    },
    height: natureHeight(doc.defaultView?.innerHeight ?? 0),
    className: 'chart chart-collector',
  });
  setBeamLines(chart, chapter, chosen.formula, voltages, 'hypothesis', 'curve-hypothesis');
  setGhost(chart, chapter, chosen, ghost, voltages);
  drawCurves(chart.element);
  return chart;
}

export function scanLine(chart, index, shown) {
  chart.setCurve(
    `scan-${index}`,
    shown.map(({ x, y }) => ({ x, y })),
    `curve-scan scan-${index}`,
  );
}

export function scanChart({ doc, t, chapter, chosen, ghost, voltage, readings, depth = 'explorer' }) {
  const chart = collectorChart({ doc, t, chapter, chosen, ghost, voltages: [voltage] });
  for (const { x, y } of readings) chart.addPoint({ x, y, sigma: 0 });
  scanLine(chart, 0, readings);
  drawHistorical(chart, historicalPoints(chapter, depth).filter((p) => p.at.voltage === voltage));
  return chart;
}

export function countRow(doc, t, voltage, count) {
  const row = element(doc, 'p', 'chapter-count');
  row.textContent = t('ch07.readings', { params: { count, voltage } });
  return row;
}

export function scanItem(doc, t, index, voltage) {
  const item = element(doc, 'li', null, `scan-${index}`);
  item.textContent = t('ch07.scan', { params: { voltage } });
  return item;
}

export function scanLegend(doc, t, voltages) {
  const list = element(doc, 'ul', 'ch07-scans');
  list.append(...voltages.map((voltage, i) => scanItem(doc, t, i, voltage)));
  return list;
}

export function peaksLine(doc, t, peaks) {
  const lang = doc.documentElement.lang;
  const line = element(doc, 'p', 'ch07-peaks');
  const items = peaks.map((p) => t('ch07.peakAt', { params: { angle: p.x, voltage: p.voltage } }));
  line.textContent = t('ch07.peaks', { params: { peaks: formatList(lang, items) } });
  return line;
}

function legends({ doc, t, chapter, chosen, ghost }) {
  const lang = doc.documentElement.lang;
  const mine = element(doc, 'p', null, 'legend-hypothesis');
  mine.textContent = t('chapter.curve', { params: { name: chosen.person } });
  const items = [mine];
  if (hasMark(ghost)) {
    const mark = element(doc, 'p', null, 'legend-ghost');
    mark.textContent = t('ch07.ghostMark', {
      params: { value: formatTimes(lang, ghost.mark.value, chapter.prediction.axis.decimals) },
    });
    items.push(mark);
  } else if (hasOtherGhost(chosen, ghost)) {
    const other = element(doc, 'p', null, 'legend-ghost');
    other.textContent = t('chapter.ghost');
    items.push(other);
  }
  return items;
}

function liveRegion(doc) {
  const live = element(doc, 'div', 'ch07-live', 'visually-hidden');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  return live;
}

export function natureView({ doc, t, chapter, chart, chosen, ghost, voltage, count, scans }) {
  const view = element(doc, 'div', 'chapter-nature');
  view.append(
    countRow(doc, t, voltage, count),
    chart.element,
    scanLegend(doc, t, scans),
    ...legends({ doc, t, chapter, chosen, ghost }),
    liveRegion(doc),
  );
  return view;
}

function verdictParts({ doc, t, chapter, chosen, verdict, depth, picker }) {
  if (!verdict.holds) {
    const gap = t('ch07.gap', { params: { moved: verdict.moved } });
    return gapParts({ doc, t, chapter, chosen, gap, outcome: verdict.outcome });
  }
  const parts = holdsParts({ doc, t, chapter, depth, outcome: verdict.outcome });
  return picker ? [...parts.slice(0, -2), picker, ...parts.slice(-2)] : parts;
}

export function verdictView({
  doc,
  t,
  chapter,
  chart,
  chosen,
  ghost,
  verdict,
  depth,
  scans,
  picker = null,
}) {
  const view = element(doc, 'div');
  const points = historicalPoints(chapter, depth()).filter((p) => scans.includes(p.at.voltage));
  drawHistorical(chart, points);
  view.append(
    chart.element,
    scanLegend(doc, t, scans),
    ...legends({ doc, t, chapter, chosen, ghost }),
    ...historicalLegends({ doc, t, chapter, points, depth: depth() }),
    peaksLine(doc, t, verdict.peaks),
    verdictLabel(doc, t, chosen),
    ...verdictParts({ doc, t, chapter, chosen, verdict, depth, picker }),
  );
  return view;
}
