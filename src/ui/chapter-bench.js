import { element } from './chapter-views.js';
import { railSlots, canPlace, place, removeInstrument, slotOf, isReady, restoreBench } from '../game/bench.js';
import { hintOf } from '../game/bench-hint.js';
import { createBenchStage } from './bench-stage.js';
import { attachDrawerDrag } from './bench-drag-view.js';

export function createBenchView({ doc, t, chapter, sound, onChange, stage3d = null }) {
  const { instruments } = chapter;
  const root = element(doc, 'div', null, 'chapter-bench');
  let bench = {};
  let selected = null;
  let hinted = null;
  let message = '';
  let note = null;
  const status = element(doc, 'p', 'bench-status');
  status.setAttribute('aria-live', 'polite');
  const body = element(doc, 'div', null, 'bench-body');
  root.append(body, status);
  const stage = stage3d ? createBenchStage({ doc, ...stage3d, places: railSlots(instruments), onPick: (slot) => tapSlot(slot) }) : null;
  if (stage) root.prepend(stage.element);

  const byId = (id) => instruments.find((item) => item.id === id);
  const nameOf = (item) => t(item.key);
  const slotName = (slot) => t(`bench.slot.${slot}`);
  const currentHint = () => hintOf({ ready: isReady(bench), selected, note });
  const hintText = () => {
    const { key, params } = currentHint();
    return t(key, { params });
  };

  function markSlot(node, slot) {
    const picked = byId(selected);
    node.classList.toggle('lit', Boolean(picked && canPlace(picked, slot)));
    node.classList.toggle('disabled', Boolean(picked && !canPlace(picked, slot)));
  }

  function slotButton(slot) {
    const mounted = byId(bench[slot]);
    const node = element(doc, 'button', null, 'bench-slot');
    node.type = 'button';
    node.dataset.slot = slot;
    markSlot(node, slot);
    const name = element(doc, 'span', null, 'bench-slot-name');
    name.textContent = mounted ? nameOf(mounted) : '';
    const label = element(doc, 'span', null, 'bench-slot-label');
    label.textContent = slotName(slot);
    node.append(name, label);
    node.addEventListener('click', () => tapSlot(slot));
    return node;
  }

  function rail() {
    const list = element(doc, 'ol', 'bench-rail');
    list.append(...railSlots(instruments).map((slot) => { const item = element(doc, 'li'); item.append(slotButton(slot)); return item; }));
    return list;
  }

  function toolButton(item) {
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
    node.addEventListener('click', () => tapTool(item.id));
    return node;
  }

  function drawer() {
    const node = element(doc, 'div', 'bench-drawer');
    node.append(...instruments.map((item) => toolButton(item)));
    return node;
  }

  function litPlaces() {
    const picked = byId(selected);
    if (!picked) return [];
    return railSlots(instruments).filter((slot) => canPlace(picked, slot) && !bench[slot]);
  }

  function draw() {
    const hint = element(doc, 'p', null, 'bench-hint');
    hint.textContent = hintText();
    const drawerTitle = element(doc, 'h2', null, 'bench-drawer-title');
    drawerTitle.textContent = t('bench.drawer');
    if (status.textContent !== message) status.textContent = message;
    body.replaceChildren(hint, rail(), drawerTitle, drawer());
    stage?.show(bench, litPlaces());
  }

  function update() {
    draw();
    onChange();
  }

  function mark() {
    for (const node of root.querySelectorAll('.bench-tool')) {
      node.setAttribute('aria-pressed', String(node.dataset.instrument === selected));
    }
    for (const node of root.querySelectorAll('.bench-slot')) markSlot(node, node.dataset.slot);
    root.querySelector('.bench-hint').textContent = hintText();
    stage?.show(bench, litPlaces());
  }

  function pickForDrag(id) {
    selected = id;
    hinted = null;
    mark();
  }

  function tapTool(id) {
    const slot = slotOf(bench, id);
    if (slot !== null) {
      selected = null;
      hinted = null;
      takeOut(slot);
    } else {
      selected = selected === id ? null : id;
      hinted = null; note = null;
    }
    update();
  }

  function tapSlot(slot, byDrag = false) {
    const picked = byId(selected);
    if (picked) placeSelected(picked, slot, byDrag);
    else if (byId(bench[slot])) takeOut(slot);
    else hintFor(slot);
    update();
  }

  function hintFor(slot) {
    const item = instruments.find((candidate) => candidate.slot === slot);
    hinted = item?.id ?? null;
    if (item) message = t('bench.firstTap', { params: { instrument: nameOf(item) } });
  }

  function placeSelected(picked, slot, byDrag) {
    if (!canPlace(picked, slot)) return;
    bench = place(bench, picked, slot);
    selected = null;
    note = byDrag ? null : { key: 'bench.hintDrag' };
    sound.tick(0.5);
    message = t('bench.placed', { params: { slot: slotName(slot), instrument: nameOf(picked) } });
  }

  function takeOut(slot) {
    const item = byId(bench[slot]);
    bench = removeInstrument(bench, item.id);
    note = { key: 'bench.hintRemoved', params: { slot: slotName(slot) } };
    message = t('bench.removed', { params: { instrument: nameOf(item) } });
  }

  const cancelDrag = attachDrawerDrag({
    doc,
    root,
    canDrag: (id) => slotOf(bench, id) === null,
    nameOf: (id) => nameOf(byId(id)),
    onPick: pickForDrag,
    onDrop: (slot) => {
      if (slot) tapSlot(slot, true);
    },
  });

  return Object.freeze({
    view() {
      draw();
      return root;
    },
    ready() {
      return isReady(bench);
    },
    leave() {
      cancelDrag();
      stage?.hide();
    },
    state() {
      return { slots: { ...bench }, selected, ready: isReady(bench), hint: currentHint().key, scene: stage ? stage.state() : null };
    },
    snapshot() {
      return { bench: { ...bench } };
    },
    restore(snapshot) {
      bench = restoreBench(snapshot?.bench, instruments);
      selected = null;
      hinted = null; note = null;
      message = '';
    },
  });
}
