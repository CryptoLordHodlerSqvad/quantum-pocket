import { challengesDone, relativeFlashes } from '../chapters/ch03-explore.js';
import { formatNumber } from '../i18n/format.js';
import { createExploreStrip } from './explore-strip.js';
import { challengeList, rangeInput, textNode } from './explore-parts.js';
import { element, roundTo } from './chapter-views.js';
import { moreButton } from './more.js';
import { apparatus } from './ch03-tracks.js';
import { metalGroup, placeScreen, screenMarker, stepRow } from './ch03-explore-parts.js';

export function createScatterExplore({ doc, t, chapter, onChange, depth, sound }) {
  const { explore } = chapter;
  const angles = explore.angle.values;
  const done = new Set();
  const known = new Set(explore.challenges.map((c) => c.id));
  const strip = createExploreStrip({ doc, t, challenges: explore.challenges });
  let metal = explore.reference.metal;
  let energy = explore.energy.start;
  let angleIndex = angles.indexOf(explore.angle.start);
  let nodes = null;

  function refresh() {
    const angle = angles[angleIndex];
    const fresh = challengesDone({ chapter, metal, energy, angle }).filter((id) => !done.has(id));
    for (const id of fresh) done.add(id);
    if (fresh.length) sound.chime?.();
    const flashes = relativeFlashes(chapter, metal, energy, angle);
    const value = formatNumber(doc.documentElement.lang, flashes, { maximumSignificantDigits: 2 });
    nodes.value.textContent = t('ch03.explore.value', {
      params: { value, reference: explore.energy.start },
    });
    nodes.energyRange.value = String(energy);
    nodes.energyRange.setAttribute(
      'aria-valuetext',
      t('ch03.explore.energyText', { params: { value: energy } }),
    );
    nodes.angleRange.value = String(angleIndex);
    nodes.angleRange.setAttribute(
      'aria-valuetext',
      t('ch03.explore.angleText', { params: { value: angle } }),
    );
    for (const node of nodes.metals) {
      node.setAttribute('aria-pressed', String(node.dataset.metal === metal));
    }
    placeScreen(nodes.screen, angle);
    strip.update(done, fresh);
    for (const [id, item] of nodes.challenges) item.classList.toggle('done', done.has(id));
  }

  function update() {
    refresh();
    onChange();
  }

  function setEnergy(value) {
    energy = roundTo(Math.min(explore.energy.max, Math.max(explore.energy.min, value)), 1);
    update();
  }

  function setAngleIndex(index) {
    angleIndex = Math.min(angles.length - 1, Math.max(0, index));
    update();
  }

  function setMetal(id) {
    metal = id;
    update();
  }

  function energyRow() {
    nodes.energyRange = rangeInput(doc, explore.energy, explore.energy.step, setEnergy);
    nodes.energyRange.id = 'explore-energy';
    nodes.energyRange.setAttribute('aria-label', t('ch03.explore.energy'));
    const step = explore.energy.step;
    return stepRow(doc, {
      less: {
        id: 'explore-slower',
        label: t('ch03.explore.slower'),
        onTap: () => setEnergy(energy - step),
      },
      more: {
        id: 'explore-faster',
        label: t('ch03.explore.faster'),
        onTap: () => setEnergy(energy + step),
      },
      range: nodes.energyRange,
    });
  }

  function angleRow() {
    nodes.angleRange = rangeInput(doc, { min: 0, max: angles.length - 1 }, 1, setAngleIndex);
    nodes.angleRange.id = 'explore-angle';
    nodes.angleRange.setAttribute('aria-label', t('ch03.explore.angle'));
    return stepRow(doc, {
      less: {
        id: 'explore-smaller',
        label: t('ch03.explore.smaller'),
        onTap: () => setAngleIndex(angleIndex - 1),
      },
      more: {
        id: 'explore-larger',
        label: t('ch03.explore.larger'),
        onTap: () => setAngleIndex(angleIndex + 1),
      },
      range: nodes.angleRange,
    });
  }

  function view() {
    const value = element(doc, 'p', 'explore-value');
    const { list, items } = challengeList(doc, t, explore.challenges);
    const screen = screenMarker(doc);
    const box = apparatus(doc, 'ch03-box');
    box.append(screen);
    const boxHolder = element(doc, 'div', 'explore-box');
    boxHolder.append(box);
    const picker = metalGroup(doc, t, explore.metals, setMetal);
    const explain = textNode(doc, 'p', t('ch03.explore.explain'), null, 'explore-explain');
    const more = moreButton({
      doc,
      t,
      paragraph: explain,
      key: 'ch03.explore.explain',
      depth: depth(),
    });
    nodes = { value, screen, metals: picker.buttons, challenges: items };
    const root = element(doc, 'div', 'chapter-explore');
    root.append(
      boxHolder,
      value,
      strip.element,
      picker.group,
      energyRow(),
      angleRow(),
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
      const angle = angles[angleIndex];
      return {
        metal,
        energy,
        angle,
        value: relativeFlashes(chapter, metal, energy, angle),
        challenges: doneIds(),
        strip: strip.state(),
      };
    },
  };
}
