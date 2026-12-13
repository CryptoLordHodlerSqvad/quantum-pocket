import { svgElement } from './chart.js';

export const TOP_VIEW = Object.freeze({
  width: 240,
  height: 150,
  sourceX: 14,
  foilX: 130,
  centreY: 75,
  ring: 60,
});
export const THIN_KEPT = 20;

const { width, height, sourceX, foilX, centreY, ring } = TOP_VIEW;

export function ringPoint(angle, side) {
  return {
    x: foilX + ring * Math.cos(angle),
    y: centreY - side * ring * Math.sin(angle),
  };
}

export function apparatus(doc, id) {
  const svg = svgElement(doc, 'svg', {
    id,
    class: 'ch03-view',
    viewBox: `0 0 ${width} ${height}`,
    'aria-hidden': 'true',
    focusable: 'false',
  });
  svg.append(
    svgElement(doc, 'circle', { cx: foilX, cy: centreY, r: ring, class: 'ch03-ring' }),
    svgElement(doc, 'rect', {
      x: sourceX - 10,
      y: centreY - 6,
      width: 12,
      height: 12,
      class: 'ch03-source',
    }),
    svgElement(doc, 'line', {
      x1: foilX,
      y1: centreY - 12,
      x2: foilX,
      y2: centreY + 12,
      class: 'ch03-foil',
    }),
  );
  return svg;
}

function trackPoints(angle, side) {
  const end = ringPoint(angle, side);
  const points = `${sourceX},${centreY} ${foilX},${centreY} ${end.x.toFixed(1)},${end.y.toFixed(1)}`;
  return { points, end };
}

function dotAt(doc, { x, y }) {
  return svgElement(doc, 'circle', { cx: x, cy: y, r: 1.2, class: 'ch03-dot' });
}

export function createTracks(doc) {
  const element = apparatus(doc, 'ch03-tracks');
  const thinGroup = svgElement(doc, 'g', { class: 'ch03-thin' });
  const backGroup = svgElement(doc, 'g', { class: 'ch03-back' });
  const dotGroup = svgElement(doc, 'g', { class: 'ch03-dots' });
  element.append(thinGroup, backGroup, dotGroup);
  const thinTracks = [];

  function alpha(index, angle) {
    const { points, end } = trackPoints(angle, index % 2 === 0 ? 1 : -1);
    const line = svgElement(doc, 'polyline', { class: 'ch03-track', points });
    thinGroup.append(line);
    thinTracks.push(line);
    if (thinTracks.length > THIN_KEPT) thinTracks.shift().remove();
    dotGroup.append(dotAt(doc, end));
  }

  function back(index, angle) {
    const { points, end } = trackPoints(angle, index % 2 === 0 ? 1 : -1);
    backGroup.append(svgElement(doc, 'polyline', { class: 'ch03-track back flash', points }));
    dotGroup.append(dotAt(doc, end));
  }

  function state() {
    return {
      thin: thinGroup.children.length,
      back: backGroup.children.length,
      dots: dotGroup.children.length,
    };
  }

  return Object.freeze({ element, alpha, back, state });
}
