import { challengesDone, hitsMm, snap, spreadDeg, startSetting } from '../chapters/ch07-explore.js';
import { wavelengthAngstrom } from '../chapters/ch07-scan.js';
import { element } from './chapter-views.js';
import { challengeList, rangeInput, textNode } from './explore-parts.js';
import { createExploreStrip } from './explore-strip.js';
import { formatTimes } from './predict-axis.js';
import { stepRow } from './ch03-explore-parts.js';
import { slitDrawing } from './ch07-slit.js';
import { moreButton } from './more.js';

export function sliderRow(doc, { id, label, less, more, range }) {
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

export function createSlitExplore({ doc, t, chapter, onChange, depth, sound }) {
  const { explore } = chapter;
  const start = startSetting(chapter);
  const done = new Set();
  const known = new Set(explore.challenges.map((c) => c.id));
  const strip = createExploreStrip({ doc, t, challenges: explore.challenges });
  let voltage = start.voltage;
  let sigmaNm = start.sigmaNm;
  let hits = 0;
  let nodes = null;

  function markChallenges() {
    const fresh = challengesDone(chapter, { voltage, sigmaNm }).filter((id) => !done.has(id));
    for (const id of fresh) done.add(id);
    if (fresh.length) sound.chime?.();
    strip.update(done, fresh);
    for (const [id, item] of nodes.challenges) item.classList.toggle('done', done.has(id));
  }

  function refresh() {
    const lang = doc.documentElement.lang;
    const drawn = hitsMm(chapter, voltage, sigmaNm);
    hits = drawn.length;
    nodes.drawing.replaceChildren(slitDrawing(doc, lang, explore.screenHalfWidthMm, drawn));
    nodes.value.textContent = t('ch07.explore.value', {
      params: {
        wavelength: formatTimes(lang, wavelengthAngstrom(voltage), 2),
        spread: formatTimes(lang, spreadDeg(voltage, sigmaNm), 2),
      },
    });
    nodes.voltage.value = String(voltage);
    nodes.voltage.setAttribute(
      'aria-valuetext',
      t('ch07.voltage.valueText', { params: { value: voltage } }),
    );
    nodes.slit.value = String(sigmaNm);
    nodes.slit.setAttribute(
      'aria-valuetext',
      t('ch07.explore.slitText', { params: { value: sigmaNm } }),
    );
    markChallenges();
  }

  function update() {
    refresh();
    onChange();
  }

  function setVoltage(value) {
    const next = snap(explore.voltage, value);
    if (next === voltage) return;
    voltage = next;
    update();
  }

  function setSlit(value) {
    const next = snap(explore.sigmaNm, value);
    if (next === sigmaNm) return;
    sigmaNm = next;
    update();
  }

  function view() {
    const { step: voltageStep } = explore.voltage;
    const { step: slitStep } = explore.sigmaNm;
    const drawing = element(doc, 'div', 'explore-drawing');
    const axis = textNode(doc, 'p', t('ch07.explore.axisX'), 'ch07-axis-label', 'explore-note');
    const box = element(doc, 'div', 'explore-box');
    box.append(drawing, axis);
    const value = element(doc, 'p', 'explore-value');
    const voltageRange = rangeInput(doc, explore.voltage, voltageStep, setVoltage);
    const slitRange = rangeInput(doc, explore.sigmaNm, slitStep, setSlit);
    const voltageRow = sliderRow(doc, {
      id: 'explore-voltage',
      label: t('ch07.voltage.label'),
      less: { label: t('ch07.voltage.less'), onTap: () => setVoltage(voltage - voltageStep) },
      more: { label: t('ch07.voltage.more'), onTap: () => setVoltage(voltage + voltageStep) },
      range: voltageRange,
    });
    const slitSlider = sliderRow(doc, {
      id: 'explore-slit',
      label: t('ch07.explore.slit'),
      less: { label: t('ch07.explore.narrower'), onTap: () => setSlit(sigmaNm - slitStep) },
      more: { label: t('ch07.explore.wider'), onTap: () => setSlit(sigmaNm + slitStep) },
      range: slitRange,
    });
    const explain = textNode(doc, 'p', t('ch07.explore.explain'), null, 'explore-explain');
    const more = moreButton({
      doc,
      t,
      paragraph: explain,
      key: 'ch07.explore.explain',
      depth: depth(),
    });
    const { list, items } = challengeList(doc, t, explore.challenges);
    nodes = { drawing, value, voltage: voltageRange, slit: slitRange, challenges: items };
    const root = element(doc, 'div', 'chapter-explore');
    root.append(
      box,
      textNode(doc, 'p', t('ch07.explore.dots'), 'ch07-dots', 'explore-note'),
      value,
      strip.element,
      voltageRow,
      slitSlider,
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
      return {
        voltage,
        sigmaNm,
        spread: spreadDeg(voltage, sigmaNm),
        hits,
        challenges: doneIds(),
        strip: strip.state(),
      };
    },
  };
}
