import { listenForDrag } from './bench-drag.js';
import { createGhost } from './bench-ghost.js';

export function attachDrawerDrag({ doc, root, canDrag, nameOf, onPick, onDrop }) {
  let ghost = null;

  function slotAt(x, y) {
    return doc.elementFromPoint(x, y)?.closest('.bench-slot') ?? null;
  }

  function markOver(x, y) {
    const under = slotAt(x, y);
    for (const slot of root.querySelectorAll('.bench-slot')) {
      slot.classList.toggle('over', slot === under && slot.classList.contains('lit'));
    }
  }

  function end() {
    ghost?.remove();
    ghost = null;
    for (const slot of root.querySelectorAll('.bench-slot')) slot.classList.remove('over');
  }

  function canStart(target) {
    const id = target.closest?.('.bench-tool')?.dataset.instrument;
    return id && canDrag(id) ? id : null;
  }

  function start(id, x, y) {
    onPick(id);
    ghost = createGhost(doc, nameOf(id));
    ghost.move(x, y);
    markOver(x, y);
  }

  function move(x, y) {
    ghost?.move(x, y);
    markOver(x, y);
  }

  function drop(x, y) {
    const slot = slotAt(x, y)?.dataset.slot ?? null;
    end();
    onDrop(slot);
  }

  const controller = new AbortController();
  const cancel = listenForDrag(root, {
    canStart,
    onStart: start,
    onMove: move,
    onDrop: drop,
    onCancel: end,
    signal: controller.signal,
  });

  return function detach() {
    cancel();
    controller.abort();
  };
}
