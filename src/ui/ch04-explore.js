import {
  challengesDone,
  clampUpper,
  jumpOf,
  lineKey,
  regionOf,
  seriesOf,
  startSeries,
  upperBounds,
} from '../chapters/ch04-levels.js';
import { visibleColour } from '../chapters/visible-colour.js';
import { element } from './chapter-views.js';
import { challengeList, textNode } from './explore-parts.js';
import { createExploreStrip } from './explore-strip.js';
import { seriesGroup, sliderRow } from './ch04-explore-parts.js';
import { ladderSvg } from './ch04-ladder.js';
import { sourcedEntry } from './sourced-entry.js';
import { moreButton } from './more.js';
import { formatTimes } from './predict-axis.js';

export function createLevelsExplore({ doc, t, chapter, onChange, depth, sound, visible }) {
  const { explore } = chapter;
  const done = new Set();
  const seen = new Set();
  const known = new Set(explore.challenges.map((c) => c.id));
  const strip = createExploreStrip({ doc, t, challenges: explore.challenges });
  let series = startSeries(chapter);
  let lower = seriesOf(chapter, series).lower;
  let upper = explore.upper.start;
  let nodes = null;

  function showRegion(nm) {
    const colour = visibleColour(nm, visible);
    nodes.colour.style.background = colour ?? '';
    nodes.colour.hidden = colour === null;
    nodes.region.hidden = colour !== null;
    nodes.region.textContent = colour === null ? t(`ch04.explore.${regionOf(nm, visible)}`) : '';
  }

  function markChallenges() {
    const fresh = challengesDone({ chapter, lower, upper, seen, visible }).filter(
      (id) => !done.has(id),
    );
    for (const id of fresh) done.add(id);
    if (fresh.length) sound.chime?.();
    strip.update(done, fresh);
    for (const [id, item] of nodes.challenges) item.classList.toggle('done', done.has(id));
  }

  function refresh() {
    const lang = doc.documentElement.lang;
    const { nm, energy } = jumpOf(upper, lower);
    const nmText = formatTimes(lang, nm, 1);
    if (regionOf(nm, visible) === 'visible') seen.add(lineKey(lower, upper));
    nodes.drawing.replaceChildren(ladderSvg(doc, t, { upper, lower, lang }));
    nodes.value.textContent = t('ch04.explore.value', {
      params: { upper, lower, nm: nmText, energy: formatTimes(lang, energy, 2) },
    });
    showRegion(nm);
    const bounds = upperBounds(chapter, lower);
    nodes.range.min = String(bounds.min);
    nodes.range.max = String(bounds.max);
    nodes.range.value = String(upper);
    nodes.range.setAttribute(
      'aria-valuetext',
      t('ch04.explore.valueText', { params: { upper, nm: nmText } }),
    );
    for (const node of nodes.series) {
      node.setAttribute('aria-pressed', String(node.dataset.series === series));
    }
    markChallenges();
  }

  function update() {
    refresh();
    onChange();
  }

  function setUpper(value) {
    upper = clampUpper(chapter, lower, value);
    update();
  }

  function setSeries(id) {
    series = id;
    lower = seriesOf(chapter, id).lower;
    setUpper(upper);
  }

  function view() {
    const colour = element(doc, 'span', 'ch04-colour', 'ch04-swatch');
    colour.setAttribute('aria-hidden', 'true');
    const value = element(doc, 'p', 'explore-value');
    const region = element(doc, 'p', 'explore-region');
    const drawing = element(doc, 'div', 'explore-drawing');
    const readout = element(doc, 'div', null, 'ch04-readout');
    readout.append(value, colour, region);
    const box = element(doc, 'div', 'explore-box');
    box.append(drawing);
    const group = seriesGroup(doc, t, explore.series, setSeries);
    const slider = sliderRow(doc, t, upperBounds(chapter, lower), {
      onStep: (step) => setUpper(upper + step),
      onValue: setUpper,
    });
    const { list, items } = challengeList(doc, t, explore.challenges);
    nodes = {
      drawing,
      value,
      colour,
      region,
      range: slider.range,
      series: group.buttons,
      challenges: items,
    };
    const explain = textNode(doc, 'p', t('ch04.explore.explain'), null, 'explore-explain');
    const more = moreButton({
      doc,
      t,
      paragraph: explain,
      key: 'ch04.explore.explain',
      depth: depth(),
    });
    const root = element(doc, 'div', 'chapter-explore');
    root.append(
      box,
      readout,
      strip.element,
      group.element,
      slider.element,
      explain,
      more,
      textNode(doc, 'h3', t('ch04.franckHertzTitle')),
      sourcedEntry(doc, t, 'explore-franck-hertz', chapter.franckHertz),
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
    leave() {},
    restore,
    snapshot() {
      return { temperature: null, challenges: doneIds() };
    },
    state() {
      const { nm, energy } = jumpOf(upper, lower);
      return {
        series,
        lower,
        upper,
        nm,
        energy,
        region: regionOf(nm, visible),
        seen: [...seen],
        challenges: doneIds(),
        strip: strip.state(),
      };
    },
  };
}
