const SVG_NS = 'http://www.w3.org/2000/svg';

export function svgNode(doc, tag, attrs = {}) {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}

export function slotBox(doc, slot, box, state) {
  return svgNode(doc, 'rect', {
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
    class: state === 'lit' ? 'schematic-slot lit' : 'schematic-slot',
    'data-schematic-slot': slot,
  });
}

export function partPaths(doc, part, className) {
  const paths = part.paths.map((d) => svgNode(doc, 'path', { d, class: className }));
  for (const d of part.band ?? []) paths.push(svgNode(doc, 'path', { d, class: 'schematic-band' }));
  return paths;
}

export function callout(doc, [x, y], n) {
  const group = svgNode(doc, 'g', { class: 'schematic-callout' });
  const text = svgNode(doc, 'text', { x, y, dy: '0.35em', 'text-anchor': 'middle' });
  text.textContent = String(n);
  group.append(svgNode(doc, 'circle', { cx: x, cy: y, r: 9 }), text);
  return group;
}

function horizontalDimension(doc, { from, to, y }, label) {
  const group = svgNode(doc, 'g', { class: 'schematic-dim' });
  const text = svgNode(doc, 'text', { x: (from + to) / 2, y: y + 13, 'text-anchor': 'middle' });
  text.textContent = label;
  group.append(
    svgNode(doc, 'line', { x1: from, y1: y, x2: to, y2: y }),
    svgNode(doc, 'line', { x1: from, y1: y - 4, x2: from, y2: y + 4 }),
    svgNode(doc, 'line', { x1: to, y1: y - 4, x2: to, y2: y + 4 }),
    text,
  );
  return group;
}

function verticalDimension(doc, { from, to, x }, label) {
  const group = svgNode(doc, 'g', { class: 'schematic-dim' });
  const text = svgNode(doc, 'text', { x, y: to + 13, 'text-anchor': 'middle' });
  text.textContent = label;
  group.append(
    svgNode(doc, 'line', { x1: x, y1: from, x2: x, y2: to }),
    svgNode(doc, 'line', { x1: x - 4, y1: from, x2: x + 4, y2: from }),
    svgNode(doc, 'line', { x1: x - 4, y1: to, x2: x + 4, y2: to }),
    text,
  );
  return group;
}

export function dimension(doc, dim, label) {
  return typeof dim.x === 'number' ? verticalDimension(doc, dim, label) : horizontalDimension(doc, dim, label);
}
