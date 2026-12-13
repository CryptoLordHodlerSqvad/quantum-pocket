import {
  challengesDone,
  exploreTrack,
  kineticMeV,
  PARTICLES,
  radiusCm,
  snap,
  startSetting,
  trackEnd,
} from '../chapters/ch09-explore.js';
import { element } from './chapter-views.js';
import { createChamber } from './ch09-chamber.js';
import { sliderRow } from './ch07-explore.js';
import { challengeList, rangeInput, textNode } from './explore-parts.js';
import { createExploreStrip } from './explore-strip.js';
import { formatTimes } from './predict-axis.js';
import { moreButton } from './more.js';

function particleButton(doc, t, id, onPick) {
  const node = element(doc, 'button', null, 'ch09-particle');
  node.type = 'button';
  node.dataset.particle = id;
  node.textContent = t(`ch09.explore.${id}`);
  node.addEventListener('click', () => onPick(id));
  return { id, node };
}

function particleGroup(doc, t, onPick) {
  const label = textNode(doc, 'p', t('ch09.explore.particle'), 'ch09-particles-label');
  const group = element(doc, 'div', 'ch09-particles');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-labelledby', 'ch09-particles-label');
  const buttons = PARTICLES.map((id) => particleButton(doc, t, id, onPick));
  group.append(...buttons.map((entry) => entry.node));
  return { label, group, buttons };
}

export function createTrackExplore({ doc, t, chapter, onChange, depth, sound }) {
  const { explore } = chapter;
  const done = new Set();
  const known = new Set(explore.challenges.map((c) => c.id));
  const strip = createExploreStrip({ doc, t, challenges: explore.challenges });
  let setting = startSetting(chapter);
  let nodes = null;

  function markChallenges() {
    const fresh = challengesDone(chapter, setting).filter((id) => !done.has(id));
    for (const id of fresh) done.add(id);
    if (fresh.length) sound.chime?.();
    strip.update(done, fresh);
    for (const [id, item] of nodes.challenges) item.classList.toggle('done', done.has(id));
  }

  function refresh() {
    const lang = doc.documentElement.lang;
    const end = trackEnd(chapter, setting);
    nodes.chamber.line('track', exploreTrack(chapter, setting), 'ch09-track');
    nodes.value.textContent = t('ch09.explore.value', {
      params: {
        radius: formatTimes(lang, radiusCm(setting), 1),
        kinetic: formatTimes(lang, kineticMeV(setting), 2),
      },
    });
    nodes.end.textContent = end.stops
      ? t('ch09.explore.stops', { params: { range: formatTimes(lang, end.range, 2) } })
      : t('ch09.explore.leaves');
    for (const entry of nodes.particles) {
      entry.node.setAttribute('aria-pressed', String(entry.id === setting.particle));
    }
    nodes.field.value = String(setting.fieldGauss);
    nodes.field.setAttribute(
      'aria-valuetext',
      t('ch09.explore.fieldText', { params: { value: setting.fieldGauss } }),
    );
    nodes.momentum.value = String(setting.momentum);
    nodes.momentum.setAttribute(
      'aria-valuetext',
      t('ch09.explore.momentumText', { params: { value: setting.momentum } }),
    );
    markChallenges();
  }

  function update() {
    refresh();
    onChange();
  }

  function change(key, next) {
    if (next === setting[key]) return;
    setting = { ...setting, [key]: next };
    update();
  }

  const setField = (value) => change('fieldGauss', snap(explore.fieldGauss, value));
  const setMomentum = (value) => change('momentum', snap(explore.momentumMeV, value));
  const setParticle = (id) => change('particle', id);

  function view() {
    const chamber = createChamber(doc, chapter, { id: 'ch09-explore-chamber', plate: false });
    const drawing = element(doc, 'div', 'explore-drawing');
    drawing.append(chamber.element);
    const note = textNode(doc, 'p', t('ch09.explore.note'), 'ch09-explore-note', 'explore-note');
    const box = element(doc, 'div', 'explore-box');
    box.append(drawing, note);
    const value = element(doc, 'p', 'explore-value');
    const end = element(doc, 'p', 'ch09-explore-end');
    const particles = particleGroup(doc, t, setParticle);
    const fieldStep = explore.fieldGauss.step;
    const momentumStep = explore.momentumMeV.step;
    const fieldRange = rangeInput(doc, explore.fieldGauss, fieldStep, setField);
    const momentumRange = rangeInput(doc, explore.momentumMeV, momentumStep, setMomentum);
    const fieldRow = sliderRow(doc, {
      id: 'explore-field',
      label: t('ch09.explore.field'),
      less: {
        label: t('ch09.explore.weaker'),
        onTap: () => setField(setting.fieldGauss - fieldStep),
      },
      more: {
        label: t('ch09.explore.stronger'),
        onTap: () => setField(setting.fieldGauss + fieldStep),
      },
      range: fieldRange,
    });
    const momentumRow = sliderRow(doc, {
      id: 'explore-momentum',
      label: t('ch09.explore.momentum'),
      less: { label: t('ch09.explore.less'), onTap: () => setMomentum(setting.momentum - momentumStep) },
      more: { label: t('ch09.explore.more'), onTap: () => setMomentum(setting.momentum + momentumStep) },
      range: momentumRange,
    });
    const explain = textNode(doc, 'p', t('ch09.explore.explain'), null, 'explore-explain');
    const more = moreButton({
      doc,
      t,
      paragraph: explain,
      key: 'ch09.explore.explain',
      depth: depth(),
    });
    const { list, items } = challengeList(doc, t, explore.challenges);
    nodes = {
      chamber,
      value,
      end,
      particles: particles.buttons,
      field: fieldRange,
      momentum: momentumRange,
      challenges: items,
    };
    const root = element(doc, 'div', 'chapter-explore');
    root.append(
      box,
      value,
      end,
      strip.element,
      particles.label,
      particles.group,
      fieldRow,
      momentumRow,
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
      const end = trackEnd(chapter, setting);
      return {
        particle: setting.particle,
        fieldGauss: setting.fieldGauss,
        momentum: setting.momentum,
        radius: radiusCm(setting),
        kinetic: kineticMeV(setting),
        stops: end.stops,
        length: end.length,
        challenges: doneIds(),
        strip: strip.state(),
      };
    },
  };
}
