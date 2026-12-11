import { TAP_SLOP_PX } from './bench-tap.js';

export function listenForOrbit(target, { onTurn, onPinch }) {
  const pointers = new Map();
  let turning = false;
  let pinching = false;
  let lastX = 0;
  let lastDistance = 0;

  function touches() {
    return [...pointers.values()];
  }

  function gap() {
    const [a, b] = touches();
    return Math.hypot(b.x - a.x, b.y - a.y);
  }

  function startPinch() {
    turning = false;
    pinching = true;
    lastDistance = gap();
  }

  function movePinch() {
    const [a, b] = touches();
    const distance = gap();
    if (lastDistance > 0) onPinch(distance / lastDistance, (a.x + b.x) / 2, (a.y + b.y) / 2);
    lastDistance = distance;
  }

  function isTurnStart(p) {
    const dx = p.x - p.startX;
    const dy = p.y - p.startY;
    return Math.abs(dx) >= TAP_SLOP_PX && Math.abs(dx) > Math.abs(dy);
  }

  function startTurn(p, event) {
    turning = true;
    lastX = p.x;
    try {
      target.setPointerCapture?.(event.pointerId);
    } catch {
      // the pointer may already be gone
    }
  }

  function onDown(event) {
    if (pointers.size >= 2) return;
    const { clientX: x, clientY: y, pointerId } = event;
    pointers.set(pointerId, { x, y, startX: x, startY: y });
    if (pointers.size === 2) startPinch();
  }

  function onMove(event) {
    const p = pointers.get(event.pointerId);
    if (!p) return;
    p.x = event.clientX;
    p.y = event.clientY;
    if (pinching) {
      if (pointers.size === 2) movePinch();
    } else if (turning) {
      onTurn(p.x - lastX);
      lastX = p.x;
    } else if (isTurnStart(p)) {
      startTurn(p, event);
    }
  }

  function onUp(event) {
    if (!pointers.delete(event.pointerId) || pointers.size > 0) return;
    turning = false;
    pinching = false;
    lastDistance = 0;
  }

  target.addEventListener('pointerdown', onDown);
  target.addEventListener('pointermove', onMove);
  target.addEventListener('pointerup', onUp);
  target.addEventListener('pointercancel', onUp);
  return () => {
    target.removeEventListener('pointerdown', onDown);
    target.removeEventListener('pointermove', onMove);
    target.removeEventListener('pointerup', onUp);
    target.removeEventListener('pointercancel', onUp);
  };
}
