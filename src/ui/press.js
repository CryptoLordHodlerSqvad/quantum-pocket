// iOS Safari applies :active only when a touchstart listener exists on the element or an ancestor.
export function enablePressedState(doc) {
  doc.addEventListener('touchstart', () => {}, { passive: true });
}
