import { element } from './chapter-views.js';
import { railSlots, canPlace, openPlaces, place, removeInstrument, slotOf, isReady, restoreBench } from '../game/bench.js';
import { fittingInstrument, hintOf, unsuitableHint } from '../game/bench-hint.js';
import { createBenchStage } from './bench-stage.js';
import { attachDrawerDrag } from './bench-drag-view.js';
import { markSlot, markIdle, railView, drawerView } from './bench-parts.js';

export function createBenchView({ doc, t, chapter, sound, onChange, stage3d = null }) {
  const { instruments } = chapter;
  const places = railSlots(instruments);
  const root = element(doc, 'div', null, 'chapter-bench');
  let bench = {};
  let selected = null;
  let hinted = null;
  let message = '';
  let note = null;
  let answer = null;
  let misplaced = null;
  let idle = false;
  const status = element(doc, 'p', 'bench-status');
  status.setAttribute('aria-live', 'polite');
  const body = element(doc, 'div', null, 'bench-body');
  root.append(body, status);
  const stage = stage3d
    ? createBenchStage({
        doc,
        ...stage3d,
        engine: chapter.engine,
        places,
        onPick: (slot) => tapSlot(slot),
        viewLabels: { group: t('bench.view'), left: t('bench.turnLeft'), right: t('bench.turnRight'), out: t('bench.zoomOut'), in: t('bench.zoomIn'), reset: t('bench.resetView') },
      })
    : null;
  if (stage) root.prepend(stage.element);

  const byId = (id) => instruments.find((item) => item.id === id);
  const nameOf = (item) => t(item.key);
  const slotName = (slot) => t(`bench.slot.${slot}`);
  const currentHint = () => hintOf({ ready: isReady(bench, places), selected, note, answer, misplaced });
  const hintText = () => {
    const { key, params } = currentHint();
    return t(key, { params });
  };

  function litPlaces() {
    const picked = byId(selected);
    return picked ? openPlaces(bench, instruments, picked) : [];
  }

  function draw() {
    const hint = element(doc, 'p', null, 'bench-hint');
    hint.textContent = hintText();
    const drawerTitle = element(doc, 'h2', null, 'bench-drawer-title');
    drawerTitle.textContent = t('bench.drawer');
    if (status.textContent !== message) status.textContent = message;
    body.replaceChildren(
      hint,
      railView({ doc, instruments, bench, picked: byId(selected), nameOf, slotName, onSlot: (slot) => tapSlot(slot) }),
      drawerTitle,
      drawerView({ doc, t, instruments, bench, selected, hinted, nameOf, onTool: tapTool }),
    );
    stage?.show(bench, litPlaces());
    if (idle) markIdle(root, true, idleSlot);
  }

  function idleSlot(slot) {
    return !isReady(bench, places) && openPlaces(bench, instruments, byId(selected)).includes(slot);
  }

  function update() {
    draw();
    onChange();
  }

  function mark() {
    for (const node of root.querySelectorAll('.bench-tool')) {
      node.setAttribute('aria-pressed', String(node.dataset.instrument === selected));
    }
    for (const node of root.querySelectorAll('.bench-slot')) markSlot(node, byId(selected), node.dataset.slot);
    root.querySelector('.bench-hint').textContent = hintText();
    if (status.textContent !== message) status.textContent = message;
    stage?.show(bench, litPlaces());
  }

  function pickForDrag(id) {
    selected = id;
    hinted = null; message = ''; misplaced = null;
    mark();
  }

  function tapTool(id) {
    const slot = slotOf(bench, id);
    message = ''; misplaced = null;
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
    const item = fittingInstrument(instruments, slot);
    hinted = item?.id ?? null;
    message = item ? t('bench.firstTap', { params: { instrument: nameOf(item) } }) : '';
  }

  function placeSelected(picked, slot, byDrag) {
    if (!canPlace(picked, slot)) return misplace(picked);
    bench = place(bench, picked, slot);
    selected = null;
    answer = null;
    misplaced = null;
    note = byDrag ? null : { key: 'bench.hintDrag' };
    sound.tick(0.5);
    message = t('bench.placed', { params: { slot: slotName(slot), instrument: nameOf(picked) } });
  }

  function misplace(picked) {
    misplaced = { key: 'bench.itsPlace', params: { slot: slotName(picked.slot) } };
    message = t(misplaced.key, { params: misplaced.params });
  }

  function takeOut(slot) {
    const item = byId(bench[slot]);
    bench = removeInstrument(bench, item.id);
    answer = null; misplaced = null;
    note = { key: 'bench.hintRemoved', params: { slot: slotName(slot) } };
    message = t('bench.removed', { params: { instrument: nameOf(item) } });
  }

  function attachDrag() {
    return attachDrawerDrag({
      doc,
      root,
      canDrag: (id) => slotOf(bench, id) === null,
      nameOf: (id) => nameOf(byId(id)),
      onPick: pickForDrag,
      onDrop: (slot) => {
        if (slot) tapSlot(slot, true);
      },
    });
  }

  let detachDrag = null;

  return Object.freeze({
    view() {
      detachDrag ??= attachDrag();
      draw();
      return root;
    },
    ready() {
      return isReady(bench, places);
    },
    answerUnsuitable() {
      answer = unsuitableHint(bench, instruments, places);
      if (answer) {
        message = t(answer.key);
        draw();
      }
      return answer !== null;
    },
    leave() {
      detachDrag?.();
      detachDrag = null;
      stage?.hide();
      idle = false;
    },
    setIdle(on) {
      idle = on;
      markIdle(root, on, idleSlot);
    },
    state() {
      return { slots: { ...bench }, selected, ready: isReady(bench, places), hint: currentHint().key, scene: stage ? stage.state() : null, idle };
    },
    snapshot() {
      return { bench: { ...bench } };
    },
    restore(snapshot) {
      bench = restoreBench(snapshot?.bench, instruments);
      selected = null;
      hinted = null; note = null; answer = null; misplaced = null;
      message = '';
      idle = false;
    },
  });
}
