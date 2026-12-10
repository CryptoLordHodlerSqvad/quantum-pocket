const SVG_NS = 'http://www.w3.org/2000/svg';
const MARGIN = { left: 32, bottom: 32, top: 8, right: 8 };
const POINT_RADIUS = 4;

export function scale([d0, d1], [r0, r1]) {
  return (v) => r0 + ((v - d0) * (r1 - r0)) / (d1 - d0);
}

function clamp(value, [min, max]) {
  return Math.min(max, Math.max(min, value));
}

function svgElement(doc, tag, attributes = {}) {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function labelText(doc, text, attributes) {
  const node = svgElement(doc, 'text', { class: 'chart-label', ...attributes });
  node.textContent = text;
  return node;
}

export function createChart({
  doc,
  x: [x0, x1],
  y: [y0, y1],
  width = 320,
  height = 200,
  labels = null,
  className = 'chart',
}) {
  const plot = {
    left: MARGIN.left,
    right: width - MARGIN.right,
    top: MARGIN.top,
    bottom: height - MARGIN.bottom,
  };
  const toX = scale([x0, x1], [plot.left, plot.right]);
  const toY = scale([y0, y1], [plot.bottom, plot.top]);
  const curves = new Map();
  let points = 0;

  const element = svgElement(doc, 'svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: className,
    role: 'img',
  });
  if (labels) {
    element.setAttribute('aria-label', `${labels.y}, ${labels.x}`);
  } else {
    element.setAttribute('aria-hidden', 'true');
  }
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
  if (labels) {
    element.append(
      labelText(doc, labels.x, {
        x: (plot.left + plot.right) / 2,
        y: height - 8,
        'text-anchor': 'middle',
      }),
      labelText(doc, labels.y, {
        x: 12,
        y: (plot.top + plot.bottom) / 2,
        transform: `rotate(-90 12 ${(plot.top + plot.bottom) / 2})`,
        'text-anchor': 'middle',
      }),
    );
  }

  function scaled({ x, y }) {
    return { x: toX(x), y: toY(clamp(y, [y0, y1])) };
  }

  function curveNode(id) {
    if (!curves.has(id)) {
      const polyline = svgElement(doc, 'polyline', { 'data-curve': id });
      curves.set(id, polyline);
      element.append(polyline);
    }
    return curves.get(id);
  }

  function setCurve(id, data, curveClass) {
    const polyline = curveNode(id);
    polyline.setAttribute('class', curveClass);
    polyline.setAttribute('points', data.map(scaled).map(({ x, y }) => `${x},${y}`).join(' '));
  }

  function addPoint({ x, y, sigma }) {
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
      svgElement(doc, 'circle', { cx, cy: toY(y), r: POINT_RADIUS }),
    );
    element.append(group);
    points += 1;
  }

  return {
    element,
    setCurve,
    addPoint,
    pointCount: () => points,
  };
}
