import { spectrum, peakMicrons, peakFactor, challengeDone, colourAt } from '../chapters/spectrum.js';
import { peakWavelength } from '../engine/radiation.js';
import { WIEN_DISPLACEMENT_X } from '../engine/constants.js';
import { formatNumber } from '../i18n/format.js';
import { element, roundTo } from './chapter-views.js';
import { moreButton } from './more.js';
import { createExploreChart, Y_MAX } from './explore-chart.js';
import { textNode, rangeInput, controlRow, challengeList, legend } from './explore-parts.js';
import { createExploreStage } from './explore-stage.js';
import { createExploreStrip } from './explore-strip.js';
import { createExploreMarks } from './explore-marks.js';
import { nearMark } from '../chapters/marks.js';
import { exploreStep, snapTemperature } from '../chapters/explore-step.js';
import { celsius } from '../chapters/ch01.js';

export function createExplore({ doc, t, chapter, colours, onChange, depth, sound, stage3d = null }) {
  const { explore } = chapter;
  const done = new Set();
  const known = new Set(explore.challenges.map((c) => c.id));
  const stage = stage3d ? createExploreStage({ doc, ...stage3d }) : null;
  const strip = createExploreStrip({ doc, t, challenges: explore.challenges });
  const marks = createExploreMarks({ doc, explore });
  let temperature = explore.start;
  let step = null;
  let nodes = null;

  function explainParams() {
    return {
      wienB: `${formatNumber(doc.documentElement.lang, Math.round(peakWavelength(1) * 1e6))} μm·K`,
      xPeak: Math.round(WIEN_DISPLACEMENT_X * 1000) / 1000,
      freqRatio: explore.params.freqRatio,
      whitePoint: explore.params.whitePoint,
    };
  }

  function peakText(T) {
    const lang = doc.documentElement.lang;
    const factor = peakFactor(T, explore.reference);
    const factorDigits =
      factor < 100 ? { maximumSignificantDigits: 2 } : { maximumFractionDigits: 0 };
    return t('explore.peak', {
      params: {
        value: formatNumber(lang, peakMicrons(T), {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
        factor: formatNumber(lang, factor, factorDigits),
        reference: explore.reference,
      },
    });
  }

  function setTemperature(value) {
    temperature = snapTemperature(explore, step, value);
    refresh();
    onChange();
  }

  function refresh() {
    const curve = spectrum(temperature);
    const fresh = explore.challenges.filter(
      (c) => !done.has(c.id) && challengeDone(c, temperature),
    );
    for (const challenge of fresh) done.add(challenge.id);
    if (fresh.length) sound.twoNote();
    const valueText = t('explore.temperature', {
      params: { value: temperature, celsius: Math.round(celsius(temperature)) },
    });
    nodes.range.value = String(temperature);
    const near = nearMark(explore.marks, temperature, done);
    nodes.range.setAttribute(
      'aria-valuetext',
      near ? t('explore.atMark', { params: { value: valueText, mark: t(near.key) } }) : valueText,
    );
    nodes.value.textContent = valueText;
    nodes.chart.update(curve);
    nodes.offScale.hidden = !curve.rayleighJeans.every((v) => v > Y_MAX);
    nodes.peak.textContent = peakText(temperature);
    const colour = colourAt(temperature, colours);
    if (stage) stage.show(colour);
    else nodes.colour.style.background = colour;
    strip.update(done, fresh.map((c) => c.id));
    marks.update(temperature, done);
    for (const [id, item] of nodes.challenges) item.classList.toggle('done', done.has(id));
  }

  function view() {
    step = exploreStep(explore, depth());
    temperature = snapTemperature(explore, step, temperature);
    const range = rangeInput(doc, explore, step, setTemperature);
    range.setAttribute('aria-label', t('explore.slider'));
    const chart = createExploreChart({ doc, t, lang: doc.documentElement.lang });
    const offScale = textNode(doc, 'p', t('explore.offScale'), 'explore-offscale');
    const colour = element(doc, 'div', 'explore-colour');
    const { list, items } = challengeList(doc, t, explore.challenges);
    nodes = {
      range,
      chart,
      offScale,
      colour,
      challenges: items,
      value: element(doc, 'p', 'explore-value'),
      peak: element(doc, 'p', 'explore-peak'),
    };
    const box = element(doc, 'div', 'explore-box');
    const label = element(doc, 'div', null, 'explore-label');
    label.append(nodes.value, textNode(doc, 'p', t('explore.colourNote'), null, 'explore-note'));
    box.append(stage ? stage.element : colour, label);
    const root = element(doc, 'div', 'chapter-explore');
    const params = explainParams();
    const explain = textNode(doc, 'p', t('ch01.explore.explain', { params }), 'explore-explain');
    const more = moreButton({ doc, t, paragraph: explain, key: 'ch01.explore.explain', params, depth: depth() });
    const colourNote = `${t('explore.colourLimit')} ${t('ch01.explore.measured', { params: { tmax: explore.measured.tmax } })} ${t('ch01.explore.markNote')}`;
    root.append(
      box,
      strip.element,
      marks.element,
      controlRow(doc, t, range, (dir) => setTemperature(temperature + dir * step)),
      nodes.peak,
      chart.element,
      ...legend(doc, t),
      offScale,
      textNode(doc, 'p', colourNote, null, 'explore-colour-note'),
      explain,
      more,
      textNode(doc, 'h3', t('explore.challenges')),
      list,
    );
    refresh();
    return root;
  }

  function inRange(value) {
    return typeof value === 'number' && value >= explore.min && value <= explore.max;
  }

  function restore({ temperature: saved, challenges }) {
    if (inRange(saved)) temperature = saved;
    for (const id of challenges.filter((c) => known.has(c))) done.add(id);
  }

  function doneIds() {
    return explore.challenges.filter((c) => done.has(c.id)).map((c) => c.id);
  }

  return {
    view,
    leave: () => stage?.hide(),
    restore,
    snapshot() {
      return { temperature, challenges: doneIds() };
    },
    state() {
      return {
        temperature,
        peakMicrons: roundTo(peakMicrons(temperature), 4),
        factor: roundTo(peakFactor(temperature, explore.reference), 2),
        challenges: doneIds(),
        colour: colourAt(temperature, colours),
        scene: stage ? stage.state() : null,
        strip: strip.state(),
        marks: marks.state(),
      };
    },
  };
}
