import { spectrum, peakMicrons, peakFactor, challengeDone, colourAt } from '../chapters/spectrum.js';
import { peakWavelength } from '../engine/radiation.js';
import { WIEN_DISPLACEMENT_X } from '../engine/constants.js';
import { formatNumber } from '../i18n/format.js';
import { element, button, roundTo } from './chapter-views.js';
import { moreButton } from './more.js';
import { createExploreChart, Y_MAX } from './explore-chart.js';

function textNode(doc, tag, text, id = null, className = null) {
  const node = element(doc, tag, id, className);
  node.textContent = text;
  return node;
}

export function createExplore({ doc, t, chapter, colours, onChange, depth, sound }) {
  const { explore } = chapter;
  const done = new Set();
  const known = new Set(explore.challenges.map((c) => c.id));
  let temperature = explore.start;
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
    temperature = Math.min(explore.max, Math.max(explore.min, value));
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
    const valueText = t('explore.temperature', { params: { value: temperature } });
    nodes.range.value = String(temperature);
    nodes.range.setAttribute('aria-label', valueText);
    nodes.value.textContent = valueText;
    nodes.chart.update(curve);
    nodes.offScale.hidden = !curve.rayleighJeans.every((v) => v > Y_MAX);
    nodes.peak.textContent = peakText(temperature);
    nodes.colour.style.background = colourAt(temperature, colours);
    for (const [id, item] of nodes.challenges) item.classList.toggle('done', done.has(id));
  }

  function rangeInput() {
    const range = element(doc, 'input', 'explore-temperature');
    range.type = 'range';
    range.min = String(explore.min);
    range.max = String(explore.max);
    range.step = String(explore.step);
    range.addEventListener('input', () => setTemperature(Number(range.value)));
    return range;
  }

  function controlRow(range) {
    const colder = button(doc, t('explore.colder'), () => setTemperature(temperature - explore.step));
    colder.id = 'explore-colder';
    const hotter = button(doc, t('explore.hotter'), () => setTemperature(temperature + explore.step));
    hotter.id = 'explore-hotter';
    const row = element(doc, 'div', null, 'explore-row');
    row.append(colder, range, hotter);
    return row;
  }

  function challengeList() {
    const list = element(doc, 'ul', 'explore-challenges');
    const items = new Map();
    for (const challenge of explore.challenges) {
      const item = textNode(doc, 'li', t(challenge.key));
      item.dataset.challenge = challenge.id;
      items.set(challenge.id, item);
    }
    list.append(...items.values());
    return { list, items };
  }

  function legend() {
    return [
      textNode(doc, 'p', t('explore.planck'), null, 'legend-planck'),
      textNode(doc, 'p', t('explore.wien'), null, 'legend-wien'),
      textNode(
        doc,
        'p',
        t('explore.today', { params: { name: 'Rayleigh, Jeans' } }),
        null,
        'legend-today',
      ),
    ];
  }

  function view() {
    const range = rangeInput();
    const chart = createExploreChart({ doc, t, lang: doc.documentElement.lang });
    const offScale = textNode(doc, 'p', t('explore.offScale'), 'explore-offscale');
    const colour = element(doc, 'div', 'explore-colour');
    const { list, items } = challengeList();
    nodes = {
      range,
      chart,
      offScale,
      colour,
      challenges: items,
      value: element(doc, 'p', 'explore-value'),
      peak: element(doc, 'p', 'explore-peak'),
    };
    const root = element(doc, 'div', 'chapter-explore');
    const params = explainParams();
    const explain = textNode(doc, 'p', t('ch01.explore.explain', { params }), 'explore-explain');
    const more = moreButton({ doc, t, paragraph: explain, key: 'ch01.explore.explain', params, depth: depth() });
    root.append(
      explain,
      more,
      controlRow(range),
      nodes.value,
      chart.element,
      ...legend(),
      offScale,
      nodes.peak,
      colour,
      textNode(doc, 'p', t('explore.colourNote'), null, 'explore-colour-note'),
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
      };
    },
  };
}
