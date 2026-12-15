export const GHOST_OFFSET_PX = 56;
export const GHOST_EDGE_PX = 8;

export function clampLeft(x, width, screenWidth) {
  const min = width / 2 + GHOST_EDGE_PX;
  const max = screenWidth - width / 2 - GHOST_EDGE_PX;
  if (max < min) return screenWidth / 2;
  return Math.min(Math.max(x, min), max);
}

export function createGhost(doc, label) {
  const node = doc.createElement('div');
  node.className = 'bench-ghost';
  node.setAttribute('aria-hidden', 'true');
  node.textContent = label;
  doc.body.append(node);
  return {
    move(x, y) {
      const width = node.offsetWidth || 0;
      const screenWidth = doc.documentElement?.clientWidth ?? Infinity;
      node.style.left = `${clampLeft(x, width, screenWidth)}px`;
      node.style.top = `${y - GHOST_OFFSET_PX}px`;
    },
    remove() {
      node.remove();
    },
  };
}
