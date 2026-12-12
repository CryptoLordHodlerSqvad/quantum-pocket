import {
  beamColour,
  challengesDone,
  energyAt,
  isUltraviolet,
  wavelengthNm,
  workFunctionOf,
} from '../chapters/ch02.js';
import { createPhotoExploreScene } from '../render/scenes/ch02-explore.js';
import { createExploreStage } from './explore-stage.js';
import { createExploreStrip } from './explore-strip.js';
import { challengeList, rangeInput, textNode } from './explore-parts.js';
import { element, button } from './chapter-views.js';
import { moreButton } from './more.js';
import { formatTimes } from './predict-axis.js';
import { millikanChart } from './ch02-explore-chart.js';

export function createPhotoExplore({ doc, t, chapter, onChange, depth, sound, stage3d = null }) {
  const { explore } = chapter;
  const { frequency } = explore;
  const done = new Set();
  const known = new Set(explore.challenges.map((c) => c.id));
  const stage = stage3d
    ? createExploreStage({ doc, ...stage3d, createScene: createPhotoExploreScene })
    : null;
  const strip = createExploreStrip({ doc, t, challenges: explore.challenges });
  let thz = frequency.start;
  let metal = chapter.experiment.metal;
  const seen = new Set([metal]);
  let nodes = null;

  const metalName = (id) => t(`ch02.metal.${id}`);

  function valueText() {
    const params = { metal: metalName(metal) };
    const energy = energyAt(thz, workFunctionOf(chapter, metal));
    if (energy === null) return t('ch02.explore.none', { params });
    const text = formatTimes(doc.documentElement.lang, energy, 2);
    return t('ch02.explore.emits', { params: { ...params, energy: text } });
  }

  function showColour(colour) {
    if (stage) {
      stage.show(colour);
    } else {
      nodes.colour.style.background = colour ?? '';
    }
  }

  function refresh() {
    const colour = beamColour(thz);
    const fresh = challengesDone({ chapter, thz, metal, seen }).filter((id) => !done.has(id));
    for (const id of fresh) done.add(id);
    if (fresh.length) sound.chime?.();
    nodes.frequency.value = String(thz);
    nodes.frequency.setAttribute(
      'aria-valuetext',
      t('ch02.explore.valueText', {
        params: { value: thz, wavelength: Math.round(wavelengthNm(thz)) },
      }),
    );
    nodes.value.textContent = valueText();
    nodes.invisible.hidden = !isUltraviolet(thz);
    for (const node of nodes.metals) {
      node.setAttribute('aria-pressed', String(node.dataset.metal === metal));
    }
    nodes.plot.replaceChildren(millikanChart({ doc, t, chapter, metal, seen, thz }).element);
    showColour(colour);
    strip.update(done, fresh);
    for (const [id, item] of nodes.challenges) item.classList.toggle('done', done.has(id));
  }

  function update() {
    refresh();
    onChange();
  }

  function setThz(value) {
    thz = Math.min(frequency.max, Math.max(frequency.min, value));
    update();
  }

  function setMetal(id) {
    metal = id;
    seen.add(id);
    update();
  }

  function metalGroup() {
    const group = element(doc, 'div', 'explore-metals');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', t('ch02.metal.group'));
    nodes.metals = explore.metals.map(({ id }) => {
      const node = button(doc, metalName(id), () => setMetal(id));
      node.dataset.metal = id;
      return node;
    });
    group.append(...nodes.metals);
    return group;
  }

  function frequencyRow() {
    const lower = button(doc, '−', () => setThz(thz - frequency.step));
    lower.id = 'explore-lower';
    lower.setAttribute('aria-label', t('ch02.explore.lower'));
    const higher = button(doc, '+', () => setThz(thz + frequency.step));
    higher.id = 'explore-higher';
    higher.setAttribute('aria-label', t('ch02.explore.higher'));
    nodes.frequency = rangeInput(doc, frequency, frequency.step, setThz);
    nodes.frequency.id = 'explore-frequency';
    nodes.frequency.setAttribute('aria-label', t('ch02.explore.frequency'));
    const row = element(doc, 'div', null, 'explore-row');
    row.append(lower, nodes.frequency, higher);
    return row;
  }

  function view() {
    const colour = element(doc, 'div', 'explore-colour');
    const value = element(doc, 'p', 'explore-value');
    const invisible = textNode(doc, 'p', t('ch02.explore.invisible'), null, 'explore-note');
    const { list, items } = challengeList(doc, t, explore.challenges);
    nodes = {
      colour,
      value,
      invisible,
      plot: element(doc, 'div', 'explore-plot'),
      challenges: items,
      metals: [],
    };
    const label = element(doc, 'div', null, 'explore-label');
    label.append(value, invisible);
    const box = element(doc, 'div', 'explore-box');
    box.append(stage ? stage.element : colour, label);
    const explain = textNode(doc, 'p', t('ch02.explore.explain'), null, 'explore-explain');
    const more = moreButton({
      doc,
      t,
      paragraph: explain,
      key: 'ch02.explore.explain',
      depth: depth(),
    });
    const root = element(doc, 'div', 'chapter-explore');
    root.append(
      box,
      strip.element,
      metalGroup(),
      frequencyRow(),
      nodes.plot,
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
    leave: () => stage?.hide(),
    restore,
    snapshot() {
      return { temperature: null, challenges: doneIds() };
    },
    state() {
      return {
        thz,
        metal,
        seen: [...seen],
        energy: energyAt(thz, workFunctionOf(chapter, metal)),
        challenges: doneIds(),
        colour: beamColour(thz),
        scene: stage ? stage.state() : null,
        strip: strip.state(),
      };
    },
  };
}
