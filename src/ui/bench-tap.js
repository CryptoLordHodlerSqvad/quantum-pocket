export const TAP_SLOP_PX = 10;

export function listenForTaps(target, onTap) {
  let pending = null;

  function onDown(event) {
    if (!event.isPrimary) {
      pending = null;
      return;
    }
    pending = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function onMove(event) {
    if (!pending || event.pointerId !== pending.pointerId) return;
    const moved = Math.hypot(event.clientX - pending.x, event.clientY - pending.y);
    if (moved >= TAP_SLOP_PX) pending = null;
  }

  function onUp(event) {
    if (!pending || event.pointerId !== pending.pointerId) return;
    const moved = Math.hypot(event.clientX - pending.x, event.clientY - pending.y);
    pending = null;
    if (moved < TAP_SLOP_PX) onTap(event.clientX, event.clientY, event.timeStamp);
  }

  function onCancel(event) {
    if (pending && event.pointerId === pending.pointerId) pending = null;
  }

  target.addEventListener('pointerdown', onDown);
  target.addEventListener('pointermove', onMove);
  target.addEventListener('pointerup', onUp);
  target.addEventListener('pointercancel', onCancel);
  return () => {
    target.removeEventListener('pointerdown', onDown);
    target.removeEventListener('pointermove', onMove);
    target.removeEventListener('pointerup', onUp);
    target.removeEventListener('pointercancel', onCancel);
  };
}
