export const LONG_PRESS_MS = 400;
export const DRAG_SLOP_PX = 10;

export function listenForDrag(target, {
  canStart,
  onStart,
  onMove,
  onDrop,
  onCancel,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
  signal,
}) {
  let press = null;
  let suppressClick = false;

  function forget() {
    if (press) clearTimer(press.timer);
    press = null;
  }

  function abort() {
    if (!press) return;
    const { dragging } = press;
    forget();
    if (dragging) onCancel();
  }

  function begin() {
    if (!press) return;
    press.dragging = true;
    try {
      target.setPointerCapture?.(press.pointerId);
    } catch {
      // the pointer may already be gone
    }
    onStart(press.id, press.x, press.y);
  }

  function handleDown(event) {
    if (!event.isPrimary) return;
    suppressClick = false;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const id = canStart(event.target);
    if (id === null || id === undefined) return;
    abort();
    press = {
      pointerId: event.pointerId,
      id,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      dragging: false,
      timer: null,
    };
    press.timer = setTimer(begin, LONG_PRESS_MS);
  }

  function handleMove(event) {
    if (!press || event.pointerId !== press.pointerId) return;
    if (press.dragging) {
      onMove(event.clientX, event.clientY);
      return;
    }
    press.x = event.clientX;
    press.y = event.clientY;
    if (Math.hypot(event.clientX - press.startX, event.clientY - press.startY) >= DRAG_SLOP_PX) forget();
  }

  function handleUp(event) {
    if (!press || event.pointerId !== press.pointerId) return;
    const { dragging } = press;
    forget();
    if (!dragging) return;
    onDrop(event.clientX, event.clientY);
    suppressClick = true;
  }

  function handleCancel(event) {
    if (!press || event.pointerId !== press.pointerId) return;
    abort();
  }

  function handleTouchMove(event) {
    if (press?.dragging && event.cancelable) event.preventDefault();
  }

  function handleContextMenu(event) {
    if (press) event.preventDefault();
  }

  function handleClick(event) {
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }

  target.addEventListener('pointerdown', handleDown, { signal });
  target.addEventListener('pointermove', handleMove, { signal });
  target.addEventListener('pointerup', handleUp, { signal });
  target.addEventListener('pointercancel', handleCancel, { signal });
  target.addEventListener('touchmove', handleTouchMove, { passive: false, signal });
  target.addEventListener('contextmenu', handleContextMenu, { signal });
  target.addEventListener('click', handleClick, { capture: true, signal });

  return function cancel() {
    abort();
  };
}
