import { challengesDone, markerValues, probabilityCurves, snapAngle, startAngle } from '../chapters/ch11-explore.js';
import { xMax } from '../chapters/ch11.js';
import { formatNumber } from '../i18n/format.js';
import { element, roundTo } from './chapter-views.js';
import { createChart, niceTicks } from './chart.js';
import { challengeList, rangeInput, textNode } from './explore-parts.js';
import { createExploreStrip } from './explore-strip.js';
import { stepRow } from './ch03-explore-parts.js';
import { armsDrawing, setArms } from './ch11-drawing.js';
import { traceLegend } from './ch11-rows.js';
import { formatTimes } from './predict-axis.js';
import { moreButton } from './more.js';

const Y_TICKS = niceTicks(0, 1, 0.5);
const STATE_DIGITS = 4;

function sliderRow(doc, { id, label, less, more, range }) {
  const row = element(doc, 'div', null, 'ch07-slider');
  const caption = textNode(doc, 'label', label, `${id}-label`);
  caption.htmlFor = id;
  range.id = id;
  const steps = stepRow(doc, {
    less: { id: `${id}-less`, label: less.label, onTap: less.onTap },
    more: { id: `${id}-more`, label: more.label, onTap: more.onTap },
    range,
  });
  row.append(caption, steps);
  return row;
}

function chartFor(doc, t, chapter, lang) {
  const x1 = xMax(chapter);
  return createChart({
    doc,
    x: [0, x1],
    y: [0, 1],
    labels: { x: t('ch11.axisX'), y: t('ch11.explore.axisY') },
    ticks: {
      x: niceTicks(0, x1, 0.5).map((value) => ({ value, label: formatNumber(lang, value) })),
      y: Y_TICKS.map((value) => ({ value, label: formatNumber(lang, value) })),
    },
    className: 'chart chart-clicks ch11-chart',
  });
}

export function createInterferometerExplore({ doc, t, chapter, onChange, depth, sound }) {
  const { marker } = chapter.explore;
  const lang = doc.documentElement.lang;
  const two = (value) => formatTimes(lang, value, 2);
  const done = new Set();
  const known = new Set(chapter.explore.challenges.map((c) => c.id));
  const strip = createExploreStrip({ doc, t, challenges: chapter.explore.challenges });
  const chart = chartFor(doc, t, chapter, lang);
  let angle = startAngle(chapter);
  let nodes = null;

  function markChallenges() {
    const fresh = challengesDone(chapter, angle).filter((id) => !done.has(id));
    for (const id of fresh) done.add(id);
    if (fresh.length) sound.chime?.();
    strip.update(done, fresh);
    for (const [id, item] of nodes.challenges) item.classList.toggle('done', done.has(id));
  }

  function refresh() {
    const { V, D, L } = markerValues(angle);
    const { d1, d2 } = probabilityCurves(chapter, angle);
    setArms(nodes.arms, angle);
    chart.setCurve('p-1', d1, 'curve-trace d1');
    chart.setCurve('p-2', d2, 'curve-trace d2');
    nodes.plate.textContent = t('ch11.explore.plate', { params: { angle } });
    nodes.value.textContent = t('ch11.explore.value', {
      params: { v: two(V), d: two(D), sum: two(V * V + D * D) },
    });
    nodes.guess.textContent = t('ch11.explore.guess', {
      params: { percent: Math.round(100 * L) },
    });
    nodes.angle.value = String(angle);
    nodes.angle.setAttribute(
      'aria-valuetext',
      t('ch11.explore.angleText', { params: { count: angle } }),
    );
    markChallenges();
  }

  function setAngle(value) {
    const next = snapAngle(chapter, value);
    if (next === angle) return;
    angle = next;
    refresh();
    onChange();
  }

  function stepBy(delta) {
    setAngle(angle + delta);
  }

  function view() {
    const box = element(doc, 'div', 'explore-box', 'ch11-box');
    const drawing = element(doc, 'div', 'explore-drawing');
    const arms = armsDrawing(doc, angle);
    drawing.append(arms, chart.element);
    box.append(drawing);
    const note = textNode(doc, 'p', t('ch11.explore.arms'), null, 'explore-note');
    const plate = element(doc, 'p', 'ch11-plate');
    const value = element(doc, 'p', 'explore-value');
    const guess = element(doc, 'p', 'ch11-guess');
    const angleRange = rangeInput(doc, marker, marker.step, setAngle);
    const angleRow = sliderRow(doc, {
      id: 'explore-angle',
      label: t('ch11.explore.angle'),
      less: { label: t('ch11.explore.less'), onTap: () => stepBy(-marker.step) },
      more: { label: t('ch11.explore.more'), onTap: () => stepBy(marker.step) },
      range: angleRange,
    });
    const explain = textNode(doc, 'p', t('ch11.explore.explain'), null, 'explore-explain');
    const more = moreButton({
      doc,
      t,
      paragraph: explain,
      key: 'ch11.explore.explain',
      depth: depth(),
    });
    const { list, items } = challengeList(doc, t, chapter.explore.challenges);
    nodes = {
      arms,
      plate,
      value,
      guess,
      angle: angleRange,
      challenges: items,
    };
    const root = element(doc, 'div', 'chapter-explore');
    root.append(
      box,
      note,
      traceLegend(doc, t),
      plate,
      value,
      guess,
      strip.element,
      angleRow,
      explain,
      more,
      textNode(doc, 'h3', t('explore.challenges')),
      list,
    );
    refresh();
    return root;
  }

  function restore({ challenges }) {
    for (const id of challenges.filter((c) => known.has(c))) done.add(id);
  }

  function doneIds() {
    return chapter.explore.challenges.filter((c) => done.has(c.id)).map((c) => c.id);
  }

  return {
    view,
    leave: () => {},
    restore,
    snapshot() {
      return { temperature: null, challenges: doneIds() };
    },
    state() {
      const { V, D, L } = markerValues(angle);
      return {
        angle,
        V: roundTo(V, STATE_DIGITS),
        D: roundTo(D, STATE_DIGITS),
        L: roundTo(L, STATE_DIGITS),
        challenges: doneIds(),
        strip: strip.state(),
      };
    },
  };
}
