export const MIN_TAP_PX = 48;

export function ndcToScreen([u, v], frame) {
  return [frame.left + ((u + 1) / 2) * frame.width, frame.top + ((1 - v) / 2) * frame.height];
}

export function rectOf(points) {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    right: Math.max(...xs),
    bottom: Math.max(...ys),
  };
}

function growTo(low, high, min) {
  const size = high - low;
  if (size >= min) return [low, high];
  const half = (min - size) / 2;
  return [low - half, high + half];
}

export function padRect(rect, min = MIN_TAP_PX) {
  const [left, right] = growTo(rect.left, rect.right, min);
  const [top, bottom] = growTo(rect.top, rect.bottom, min);
  return { left, top, right, bottom };
}

function contains(rect, x, y) {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

function distanceToCentre(rect, x, y) {
  const cx = (rect.left + rect.right) / 2;
  const cy = (rect.top + rect.bottom) / 2;
  return Math.hypot(x - cx, y - cy);
}

function nearest(entries, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const [place, rect] of entries) {
    const distance = distanceToCentre(rect, x, y);
    if (distance < bestDistance) {
      best = place;
      bestDistance = distance;
    }
  }
  return best;
}

export function pickPlace(rects, x, y, preferred = []) {
  const hits = Object.entries(rects).filter(([, rect]) => contains(rect, x, y));
  const preferredHits = hits.filter(([place]) => preferred.includes(place));
  return nearest(preferredHits.length > 0 ? preferredHits : hits, x, y);
}
