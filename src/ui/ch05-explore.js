import {
  addMagnet,
  challengesDone,
  chainSplits,
  MAX_MAGNETS,
  removeMagnet,
  startMagnets,
} from '../chapters/ch05-explore.js';
import { element, button } from './chapter-views.js';
import { challengeList, textNode } from './explore-parts.js';
import { createExploreStrip } from './explore-strip.js';
import { chainSvg, formatPercent } from './ch05-chain.js';
import { moreButton } from './more.js';

export function createMagnetsExplore({ doc, t, chapter, onChange, depth, sound }) {
  const { explore } = chapter;
  const done = new Set();
  const known = new Set(explore.challenges.map((c) => c.id));
  const strip = createExploreStrip({ doc, t, challenges: explore.challenges });
  let magnets = startMagnets(chapter);
  let nodes = null;

  function readout(splits, lang) {
    const last = splits.at(-1);
    const params = { plus: formatPercent(lang, last.plus), minus: formatPercent(lang, last.minus) };
    return t(`ch05.explore.last.${last.id}`, { params });
  }

  function markChallenges() {
    const fresh = challengesDone(chapter, magnets).filter((id) => !done.has(id));
    for (const id of fresh) done.add(id);
    if (fresh.length) sound.chime?.();
    strip.update(done, fresh);
    for (const [id, item] of nodes.challenges) item.classList.toggle('done', done.has(id));
  }

  function refresh() {
    const lang = doc.documentElement.lang;
    const splits = chainSplits(chapter, magnets);
    nodes.drawing.replaceChildren(chainSvg(doc, splits, lang));
    nodes.value.textContent = readout(splits, lang);
    const full = magnets.length >= MAX_MAGNETS;
    for (const node of nodes.magnets) node.setAttribute('aria-disabled', String(full));
    nodes.remove.setAttribute('aria-disabled', String(magnets.length <= 1));
    markChallenges();
  }

  function change(next) {
    if (next === magnets) return;
    magnets = next;
    refresh();
    onChange();
  }

  function magnetButton(magnet) {
    const node = button(doc, t(magnet.key), () => change(addMagnet(magnets, magnet.id)));
    node.dataset.magnet = magnet.id;
    return node;
  }

  function addGroup(magnetButtons) {
    const group = element(doc, 'div', 'ch05-add');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-labelledby', 'ch05-add-label');
    group.append(textNode(doc, 'p', t('ch05.explore.add'), 'ch05-add-label'), ...magnetButtons);
    return group;
  }

  function view() {
    const drawing = element(doc, 'div', 'explore-drawing');
    const box = element(doc, 'div', 'explore-box');
    box.append(drawing);
    const value = element(doc, 'p', 'explore-value');
    const magnetButtons = explore.magnets.map(magnetButton);
    const remove = button(doc, t('ch05.explore.remove'), () => change(removeMagnet(magnets)));
    remove.id = 'ch05-remove';
    const explain = textNode(doc, 'p', t('ch05.explore.explain'), null, 'explore-explain');
    const more = moreButton({
      doc,
      t,
      paragraph: explain,
      key: 'ch05.explore.explain',
      depth: depth(),
    });
    const { list, items } = challengeList(doc, t, explore.challenges);
    nodes = { drawing, value, magnets: magnetButtons, remove, challenges: items };
    const root = element(doc, 'div', 'chapter-explore');
    root.append(
      box,
      textNode(doc, 'p', t('ch05.explore.keep'), 'ch05-keep', 'explore-note'),
      value,
      strip.element,
      addGroup(magnetButtons),
      remove,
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
    leave() {},
    restore,
    snapshot() {
      return { temperature: null, challenges: doneIds() };
    },
    state() {
      return {
        magnets: [...magnets],
        splits: chainSplits(chapter, magnets).map(({ id, plus, minus }) => ({ id, plus, minus })),
        challenges: doneIds(),
        strip: strip.state(),
      };
    },
  };
}
