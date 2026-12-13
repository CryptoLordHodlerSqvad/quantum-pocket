import { challengesDone, pointsFor, shellRadii, slicePm } from '../chapters/ch08-explore.js';
import { createCloudView } from './ch08-cloud.js';
import { createExploreStrip } from './explore-strip.js';
import { challengeList, textNode } from './explore-parts.js';
import { element } from './chapter-views.js';
import { moreButton } from './more.js';
import { orbitalName, step } from './orbital-state.js';
import { orbitalRows, shellText, turnRow, updateRows } from './ch08-explore-parts.js';

export function createOrbitalExplore({
  doc,
  t,
  chapter,
  onChange,
  depth,
  sound,
  stage3d = null,
  names,
  seed,
}) {
  const { explore } = chapter;
  const lang = doc.documentElement.lang;
  const done = new Set();
  const known = new Set(explore.challenges.map((c) => c.id));
  const strip = createExploreStrip({ doc, t, challenges: explore.challenges });
  const { list, items } = challengeList(doc, t, explore.challenges);
  const box = element(doc, 'div', 'explore-box', 'ch08-box');
  const value = element(doc, 'p', 'explore-value');
  const points = element(doc, 'p', 'ch08-points');
  const sliceNote = textNode(doc, 'p', '', 'ch08-slice-note', 'explore-note');
  const colour = textNode(doc, 'p', t('ch08.colour'), 'ch08-colour', 'explore-note');
  const explain = textNode(doc, 'p', t('ch08.explore.explain'), null, 'explore-explain');
  const cloud = stage3d
    ? createCloudView({ doc, chapter, stage3d, seed, onPoints: showPoints })
    : null;
  points.hidden = !cloud;
  const noCloud = cloud ? null : textNode(doc, 'p', t('ch08.explore.noCloud'), 'ch08-no-cloud', 'explore-note');
  const turns = cloud
    ? turnRow(doc, t, { onTurn: (sign) => cloud.turn(sign), onSlice: toggleSlice })
    : null;
  const { element: rowsElement, rows } = orbitalRows(doc, t, stepOrbital);
  let orbital = { ...explore.orbitals.start };
  let slice = false;

  function showPoints(count) {
    points.textContent = t('lab.points', { params: { count } });
  }

  function refresh() {
    const { n, l } = orbital;
    updateRows(rows, orbital);
    value.textContent = shellText(t, lang, orbitalName(orbital, names), shellRadii(n, l));
    showPoints(cloud?.state().points ?? 0);
    sliceNote.textContent = t('ch08.explore.sliceNote', {
      params: { half: Math.round(slicePm(n)) },
    });
    sliceNote.hidden = !slice;
    turns?.slice.setAttribute('aria-pressed', String(slice));
    const fresh = challengesDone(chapter, orbital).filter((id) => !done.has(id));
    for (const id of fresh) done.add(id);
    if (fresh.length) sound.chime?.();
    strip.update(done, fresh);
    for (const [id, item] of items) item.classList.toggle('done', done.has(id));
  }

  function update() {
    refresh();
    onChange();
  }

  function stepOrbital(key, delta) {
    const next = step(orbital, key, delta);
    if (next[key] === orbital[key]) return;
    orbital = next;
    cloud?.mount(box, orbital, slice);
    update();
  }

  function toggleSlice() {
    slice = !slice;
    cloud.setSlice(slice);
    update();
  }

  function mountBox() {
    if (cloud) {
      cloud.mount(box, orbital, slice);
    } else {
      box.append(noCloud);
    }
  }

  function view() {
    mountBox();
    const readout = element(doc, 'div', null, 'ch08-readout');
    readout.append(value, points, sliceNote);
    const explainMore = moreButton({
      doc,
      t,
      paragraph: explain,
      key: 'ch08.explore.explain',
      depth: depth(),
    });
    const colourMore = moreButton({
      doc,
      t,
      paragraph: colour,
      key: 'ch08.colour',
      depth: depth(),
    });
    const root = element(doc, 'div', 'chapter-explore');
    root.append(box);
    if (turns) root.append(turns.element);
    root.append(
      readout,
      strip.element,
      rowsElement,
      explain,
      explainMore,
      colour,
      colourMore,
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
    leave: () => cloud?.leave(),
    restore,
    snapshot() {
      return { temperature: null, challenges: doneIds() };
    },
    state() {
      const cloudState = cloud?.state();
      return {
        n: orbital.n,
        l: orbital.l,
        m: orbital.m,
        name: orbitalName(orbital, names),
        shells: [...shellRadii(orbital.n, orbital.l)],
        points: cloudState?.points ?? 0,
        total: pointsFor(chapter, orbital.n),
        inside: cloudState?.inside ?? null,
        near: cloudState?.near ?? 0,
        slice,
        challenges: doneIds(),
        strip: strip.state(),
        cloud: cloudState ?? null,
      };
    },
  };
}
