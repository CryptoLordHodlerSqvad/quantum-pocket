import { challengesDone, exploreCurve, readout } from '../chapters/ch06-explore.js';
import { kind } from '../chapters/ch06.js';
import { formatNumber } from '../i18n/format.js';
import { createChart, niceTicks } from './chart.js';
import { createDial } from './ch06-dial.js';
import { createExploreStrip } from './explore-strip.js';
import { challengeList, rangeInput, textNode } from './explore-parts.js';
import { element, button } from './chapter-views.js';
import { moreButton } from './more.js';
import { stepRow } from './ch03-explore-parts.js';
import { formatTimes } from './predict-axis.js';

export function createComptonExplore({ doc, t, chapter, onChange, depth, sound }) {
  const { explore } = chapter;
  const { min, max, step, start } = explore.angle;
  const lang = doc.documentElement.lang;
  const [x0, x1] = kind.domain(chapter);
  const done = new Set();
  const known = new Set(explore.challenges.map((c) => c.id));
  const strip = createExploreStrip({ doc, t, challenges: explore.challenges });
  const chart = createChart({
    doc,
    x: [x0, x1],
    y: kind.range(chapter),
    labels: { x: t('ch06.axisX'), y: t('ch06.axisY') },
    ticks: {
      x: niceTicks(x0, x1, 1).map((value) => ({ value, label: formatNumber(lang, value) })),
      y: [],
    },
    className: 'chart chart-explore',
  });
  const dial = createDial(doc, explore.angle.marked);
  const value = element(doc, 'p', 'explore-value');
  const { list, items } = challengeList(doc, t, explore.challenges);
  let target = explore.targets[0].id;
  let angle = start;

  function refresh() {
    const r = readout(chapter, target, angle);
    const fresh = challengesDone({ chapter, target, angle }).filter((id) => !done.has(id));
    for (const id of fresh) done.add(id);
    if (fresh.length) sound.chime?.();
    strip.update(done, fresh);
    for (const [id, item] of items) item.classList.toggle('done', done.has(id));
    chart.setCurve('spectrum', exploreCurve(chapter, target, angle), 'curve-hypothesis');
    value.textContent = t('ch06.shiftValue', {
      params: {
        angle,
        shift: formatTimes(lang, r.shift, 2),
        line: formatTimes(lang, r.line, 2),
      },
    });
    angleRange.value = String(angle);
    angleRange.setAttribute(
      'aria-valuetext',
      t('ch06.explore.angleText', { params: { value: angle } }),
    );
    for (const node of targetButtons) {
      node.setAttribute('aria-pressed', String(node.dataset.target === target));
    }
    dial.place(angle);
  }

  function update() {
    refresh();
    onChange();
  }

  function setTarget(id) {
    target = id;
    update();
  }

  function setAngle(next) {
    angle = Math.min(max, Math.max(min, Math.round(next / step) * step));
    update();
  }

  const targetButtons = explore.targets.map(({ id, key }) => {
    const node = button(doc, t(key), () => setTarget(id));
    node.dataset.target = id;
    return node;
  });
  const targets = element(doc, 'div', 'explore-targets');
  targets.setAttribute('role', 'group');
  targets.setAttribute('aria-label', t('ch06.explore.targets'));
  targets.append(...targetButtons);

  const angleRange = rangeInput(doc, explore.angle, step, setAngle);
  angleRange.id = 'explore-angle';
  angleRange.setAttribute('aria-label', t('ch06.detectorAngle'));
  const angleRow = stepRow(doc, {
    less: {
      id: 'explore-smaller',
      label: t('ch06.explore.smaller'),
      onTap: () => setAngle(angle - step),
    },
    more: {
      id: 'explore-larger',
      label: t('ch06.explore.larger'),
      onTap: () => setAngle(angle + step),
    },
    range: angleRange,
  });

  function view() {
    const readoutRow = element(doc, 'div', null, 'ch06-readout');
    readoutRow.append(dial.element, value);
    const box = element(doc, 'div', 'explore-box', 'ch06-box');
    box.append(chart.element);
    const explain = textNode(doc, 'p', t('ch06.explore.explain'), null, 'explore-explain');
    const more = moreButton({
      doc,
      t,
      paragraph: explain,
      key: 'ch06.explore.explain',
      depth: depth(),
    });
    const root = element(doc, 'div', 'chapter-explore');
    root.append(
      box,
      readoutRow,
      strip.element,
      targets,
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
    return explore.challenges.filter((c) => done.has(c.id)).map((c) => c.id);
  }

  return {
    view,
    leave: () => {},
    restore,
    snapshot() {
      return { temperature: null, challenges: doneIds() };
    },
    state() {
      const r = readout(chapter, target, angle);
      return {
        target,
        angle,
        shift: r.shift,
        line: r.line,
        unshifted: r.unshifted,
        challenges: doneIds(),
        strip: strip.state(),
      };
    },
  };
}
