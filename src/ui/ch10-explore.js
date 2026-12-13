import { challengesDone, readout, snap, startSetting } from '../chapters/ch10-explore.js';
import { element, roundTo } from './chapter-views.js';
import { challengeList, rangeInput, textNode } from './explore-parts.js';
import { createExploreStrip } from './explore-strip.js';
import { formatNumber } from '../i18n/format.js';
import { formatTimes } from './predict-axis.js';
import { stepRow } from './ch03-explore-parts.js';
import { bellDrawing } from './ch10-drawing.js';
import { sidesText } from './ch10-rows.js';
import { moreButton } from './more.js';

function sliderRow(doc, { id, label, less, more, range }) {
  const row = element(doc, 'div', null, 'ch10-slider');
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

export function createBellExplore({ doc, t, chapter, onChange, depth, sound }) {
  const { explore } = chapter;
  const { secondDeg, step } = explore.angles;
  const wall = chapter.experiment.wallS;
  const lang = doc.documentElement.lang;
  const start = startSetting(chapter);
  const done = new Set();
  const known = new Set(explore.challenges.map((c) => c.id));
  const strip = createExploreStrip({ doc, t, challenges: explore.challenges });
  let a = start.a;
  let b = start.b;
  let nodes = null;

  function markChallenges() {
    const fresh = challengesDone(chapter, { a, b }).filter((id) => !done.has(id));
    for (const id of fresh) done.add(id);
    if (fresh.length) sound.chime?.();
    strip.update(done, fresh);
    for (const [id, item] of nodes.challenges) item.classList.toggle('done', done.has(id));
  }

  function setRange(range, value) {
    range.value = String(value);
    range.setAttribute(
      'aria-valuetext',
      t('ch10.explore.angleText', { params: { value: formatNumber(lang, value) } }),
    );
  }

  function refresh() {
    const r = readout(chapter, { a, b });
    nodes.drawing.replaceChildren(bellDrawing(doc, lang, { a, b, secondDeg, S: r.S, wall }));
    nodes.angles.textContent = t('ch10.explore.angles', {
      params: { a: formatNumber(lang, a), b: formatNumber(lang, b) },
    });
    nodes.same.textContent = t('ch10.explore.same', {
      params: { percent: formatTimes(lang, r.same * 100, 0) },
    });
    nodes.sides.textContent = sidesText(t, lang, { left: r.left, right: r.right });
    nodes.value.textContent = t('ch10.explore.s', {
      params: { s: formatTimes(lang, roundTo(r.S, 6) + 0, 2) },
    });
    setRange(nodes.left, a);
    setRange(nodes.right, b);
    markChallenges();
  }

  function update() {
    refresh();
    onChange();
  }

  function setA(value) {
    const next = snap(explore.angles, value);
    if (next === a) return;
    a = next;
    update();
  }

  function setB(value) {
    const next = snap(explore.angles, value);
    if (next === b) return;
    b = next;
    update();
  }

  function view() {
    const drawing = element(doc, 'div', 'explore-drawing');
    const box = element(doc, 'div', 'explore-box');
    box.append(drawing);
    const settingsText = t('ch10.explore.settings', { params: { second: secondDeg } });
    const settings = textNode(doc, 'p', settingsText, 'ch10-settings', 'explore-note');
    const angles = textNode(doc, 'p', null, 'ch10-angles');
    const same = textNode(doc, 'p', null, 'ch10-same');
    const sides = textNode(doc, 'p', null, 'ch10-explore-sides');
    const value = textNode(doc, 'p', null, 'explore-value');
    const leftRange = rangeInput(doc, explore.angles, step, setA);
    const rightRange = rangeInput(doc, explore.angles, step, setB);
    const leftRow = sliderRow(doc, {
      id: 'explore-left',
      label: t('ch10.explore.left'),
      less: { label: t('ch10.explore.leftLess'), onTap: () => setA(a - step) },
      more: { label: t('ch10.explore.leftMore'), onTap: () => setA(a + step) },
      range: leftRange,
    });
    const rightRow = sliderRow(doc, {
      id: 'explore-right',
      label: t('ch10.explore.right'),
      less: { label: t('ch10.explore.rightLess'), onTap: () => setB(b - step) },
      more: { label: t('ch10.explore.rightMore'), onTap: () => setB(b + step) },
      range: rightRange,
    });
    const wallsParams = { low: formatNumber(lang, -wall), high: formatNumber(lang, wall) };
    const walls = textNode(
      doc,
      'p',
      t('ch10.explore.walls', { params: wallsParams }),
      'ch10-walls',
      'explore-note',
    );
    const explain = textNode(doc, 'p', t('ch10.explore.explain'), null, 'explore-explain');
    const more = moreButton({
      doc,
      t,
      paragraph: explain,
      key: 'ch10.explore.explain',
      depth: depth(),
    });
    const { list, items } = challengeList(doc, t, explore.challenges);
    nodes = {
      drawing,
      angles,
      same,
      sides,
      value,
      left: leftRange,
      right: rightRange,
      challenges: items,
    };
    const root = element(doc, 'div', 'chapter-explore');
    root.append(
      box,
      settings,
      angles,
      same,
      sides,
      value,
      strip.element,
      leftRow,
      rightRow,
      walls,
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
      const r = readout(chapter, { a, b });
      return {
        a,
        b,
        S: roundTo(r.S, 4),
        same: roundTo(r.same, 4),
        left: roundTo(r.left, 4),
        right: roundTo(r.right, 4),
        challenges: doneIds(),
        strip: strip.state(),
      };
    },
  };
}
