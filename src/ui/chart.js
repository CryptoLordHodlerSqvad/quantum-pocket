const SVG_NS = 'http://www.w3.org/2000/svg';
const MARGIN = { left: 48, bottom: 44, top: 24, right: 8 };
const POINT_RADIUS = 4;
const TICK_LENGTH = 4;
// SVG text has no width before layout: half a tick-font character, generously.
const HALF_CHAR = 3.5;
export const CHART_WIDTH = 320;

export function scale([d0, d1], [r0, r1]) {
  return (v) => r0 + ((v - d0) * (r1 - r0)) / (d1 - d0);
}

export function niceTicks(min, max, step) {
  const ticks = [];
  for (let k = Math.ceil(min / step); k * step <= max; k += 1) ticks.push(k * step);
  return ticks;
}

let clipCount = 0;

export function svgElement(doc, tag, attributes = {}) {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function labelText(doc, text, attributes) {
  const node = svgElement(doc, 'text', { class: 'chart-label', ...attributes });
  node.textContent = text;
  return node;
}

function xTick(doc, x, bottom, label) {
  const group = svgElement(doc, 'g');
  group.append(
    svgElement(doc, 'line', {
      x1: x,
      y1: bottom,
      x2: x,
      y2: bottom + TICK_LENGTH,
      class: 'chart-axis',
    }),
    labelText(doc, label, { x, y: bottom + 14, 'text-anchor': 'middle', class: 'chart-tick' }),
  );
  return group;
}

function yTick(doc, left, y, label) {
  const group = svgElement(doc, 'g');
  group.append(
    svgElement(doc, 'line', {
      x1: left - TICK_LENGTH,
      y1: y,
      x2: left,
      y2: y,
      class: 'chart-axis',
    }),
    labelText(doc, label, { x: left - 6, y: y + 4, 'text-anchor': 'end', class: 'chart-tick' }),
  );
  return group;
}

export function createChart({
  doc,
  x: [x0, x1],
  y: [y0, y1],
  width = CHART_WIDTH,
  height = 200,
  labels = null,
  decorative = false,
  ticks = { x: [], y: [] },
  reference = null,
  className = 'chart',
  margin = MARGIN,
}) {
  const edge = ticks.x.find(({ value }) => value === x1);
  const plot = {
    left: margin.left,
    right: width - Math.max(margin.right, edge ? edge.label.length * HALF_CHAR : 0),
    top: margin.top,
    bottom: height - margin.bottom,
  };
  const toX = scale([x0, x1], [plot.left, plot.right]);
  const toY = scale([y0, y1], [plot.bottom, plot.top]);
  const curves = new Map();
  let points = 0;
  const clipId = `chart-clip-${++clipCount}`;

  const element = svgElement(doc, 'svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: className,
  });
  if (decorative || !labels) {
    element.setAttribute('aria-hidden', 'true');
  } else {
    element.setAttribute('role', 'img');
    element.setAttribute('aria-label', `${labels.y}, ${labels.x}`);
  }
  const clip = svgElement(doc, 'clipPath', { id: clipId });
  clip.append(
    svgElement(doc, 'rect', {
      x: plot.left,
      y: plot.top,
      width: plot.right - plot.left,
      height: plot.bottom - plot.top,
    }),
  );
  element.append(clip);
  element.append(
    svgElement(doc, 'line', {
      x1: plot.left,
      y1: plot.top,
      x2: plot.left,
      y2: plot.bottom,
      class: 'chart-axis',
    }),
    svgElement(doc, 'line', {
      x1: plot.left,
      y1: plot.bottom,
      x2: plot.right,
      y2: plot.bottom,
      class: 'chart-axis',
    }),
  );
  element.append(
    ...ticks.x.map(({ value, label }) => xTick(doc, toX(value), plot.bottom, label)),
    ...ticks.y.map(({ value, label }) => yTick(doc, plot.left, toY(value), label)),
  );
  if (reference !== null) {
    element.append(
      svgElement(doc, 'line', {
        x1: plot.left,
        y1: toY(reference),
        x2: plot.right,
        y2: toY(reference),
        class: 'chart-reference',
      }),
    );
  }
  if (labels) {
    element.append(
      labelText(doc, labels.x, {
        x: (plot.left + plot.right) / 2,
        y: height - 4,
        'text-anchor': 'middle',
      }),
      labelText(doc, labels.y, { x: 0, y: 14, 'text-anchor': 'start' }),
    );
  }

  const curveGroup = svgElement(doc, 'g', { class: 'chart-curves' });
  element.append(curveGroup);

  function scaled({ x, y }) {
    const span = y1 - y0;
    return { x: toX(x), y: toY(Math.min(y1 + span, Math.max(y0 - span, y))) };
  }

  function curveNode(id) {
    if (!curves.has(id)) {
      const polyline = svgElement(doc, 'polyline', {
        'data-curve': id,
        'clip-path': `url(#${clipId})`,
      });
      curves.set(id, polyline);
      curveGroup.append(polyline);
    }
    return curves.get(id);
  }

  function setCurve(id, data, curveClass) {
    const polyline = curveNode(id);
    polyline.setAttribute('class', curveClass);
    polyline.setAttribute('points', data.map(scaled).map(({ x, y }) => `${x},${y}`).join(' '));
  }

  function addPoint({ x, y, sigma, r = POINT_RADIUS }) {
    const group = svgElement(doc, 'g', { class: 'chart-point' });
    const cx = toX(x);
    group.append(
      svgElement(doc, 'line', {
        x1: cx,
        y1: toY(y - sigma),
        x2: cx,
        y2: toY(y + sigma),
        class: 'chart-error',
      }),
      svgElement(doc, 'circle', { cx, cy: toY(y), r }),
    );
    element.append(group);
    points += 1;
    return group;
  }

  return { element, setCurve, addPoint, pointCount: () => points, toX, toY, plot };
}
