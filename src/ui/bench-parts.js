import { element } from './chapter-views.js';
import { railSlots, canPlace, slotOf } from '../game/bench.js';

export function markSlot(node, picked, slot) {
  node.classList.toggle('lit', Boolean(picked && canPlace(picked, slot)));
  node.classList.toggle('disabled', Boolean(picked && !canPlace(picked, slot)));
}

export function markIdle(root, on, eligible) {
  for (const node of root.querySelectorAll('.bench-slot')) node.classList.remove('idle-hint');
  if (!on) return;
  void root.offsetWidth;
  for (const node of root.querySelectorAll('.bench-slot')) {
    if (eligible(node.dataset.slot)) node.classList.add('idle-hint');
  }
}

function slotButton(opts, slot) {
  const { doc, instruments, bench, picked, nameOf, slotName, onSlot } = opts;
  const mounted = instruments.find((item) => item.id === bench[slot]);
  const node = element(doc, 'button', null, 'bench-slot');
  node.type = 'button';
  node.dataset.slot = slot;
  markSlot(node, picked, slot);
  const name = element(doc, 'span', null, 'bench-slot-name');
  name.textContent = mounted ? nameOf(mounted) : '';
  const label = element(doc, 'span', null, 'bench-slot-label');
  label.textContent = slotName(slot);
  node.append(name, label);
  node.addEventListener('click', () => onSlot(slot));
  return node;
}

export function railView(opts) {
  const { doc, instruments } = opts;
  const list = element(doc, 'ol', 'bench-rail');
  list.append(...railSlots(instruments).map((slot) => {
    const item = element(doc, 'li');
    item.append(slotButton(opts, slot));
    return item;
  }));
  return list;
}

function toolButton(opts, item) {
  const { doc, t, bench, selected, hinted, nameOf, onTool } = opts;
  const node = element(doc, 'button', null, 'bench-tool');
  node.type = 'button';
  node.dataset.instrument = item.id;
  node.setAttribute('aria-pressed', String(selected === item.id));
  node.classList.toggle('hint', hinted === item.id);
  const mounted = slotOf(bench, item.id) !== null;
  node.classList.toggle('mounted', mounted);
  const name = element(doc, 'span', null, 'bench-tool-name');
  name.textContent = nameOf(item);
  node.append(name);
  if (mounted) {
    const badge = element(doc, 'span', null, 'bench-tool-mounted');
    badge.textContent = t('bench.mounted');
    node.append(badge);
  }
  node.addEventListener('click', () => onTool(item.id));
  return node;
}

export function drawerView(opts) {
  const { doc, instruments } = opts;
  const node = element(doc, 'div', 'bench-drawer');
  node.append(...instruments.map((item) => toolButton(opts, item)));
  return node;
}
