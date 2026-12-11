export const GHOST_OFFSET_PX = 24;

export function createGhost(doc, label) {
  const node = doc.createElement('div');
  node.className = 'bench-ghost';
  node.setAttribute('aria-hidden', 'true');
  node.textContent = label;
  doc.body.append(node);
  return {
    move(x, y) {
      node.style.left = `${x}px`;
      node.style.top = `${y - GHOST_OFFSET_PX}px`;
    },
    remove() {
      node.remove();
    },
  };
}
