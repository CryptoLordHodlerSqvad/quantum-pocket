import { element, button } from './chapter-views.js';

export function textNode(doc, tag, text, id = null, className = null) {
  const node = element(doc, tag, id, className);
  node.textContent = text;
  return node;
}

export function rangeInput(doc, explore, step, onValue) {
  const range = element(doc, 'input', 'explore-temperature');
  range.type = 'range';
  range.min = String(explore.min);
  range.max = String(explore.max);
  range.step = String(step);
  range.addEventListener('input', () => onValue(Number(range.value)));
  return range;
}

export function controlRow(doc, t, range, onStep) {
  const colder = button(doc, '−', () => onStep(-1));
  colder.id = 'explore-colder';
  colder.setAttribute('aria-label', t('explore.colder'));
  const hotter = button(doc, '+', () => onStep(1));
  hotter.id = 'explore-hotter';
  hotter.setAttribute('aria-label', t('explore.hotter'));
  const row = element(doc, 'div', null, 'explore-row');
  row.append(colder, range, hotter);
  return row;
}

export function challengeList(doc, t, challenges) {
  const list = element(doc, 'ul', 'explore-challenges');
  const items = new Map();
  for (const challenge of challenges) {
    const item = textNode(doc, 'li', t(challenge.key, { params: challenge.params ?? {} }));
    item.dataset.challenge = challenge.id;
    items.set(challenge.id, item);
  }
  list.append(...items.values());
  return { list, items };
}

export function legend(doc, t) {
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
