import { markFraction, visibleMarks, nearMark } from '../chapters/marks.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const ICONS = {
  candle: [
    ['rect', { x: 6, y: 9, width: 6, height: 8, rx: 1 }],
    ['path', { d: 'M9 2c2 2.5 2 4.5 0 6c-2-1.5-2-3.5 0-6z', fill: 'currentColor' }],
  ],
  bulb: [
    ['circle', { cx: 9, cy: 7, r: 5 }],
    ['path', { d: 'M7 12v3h4v-3' }],
    ['path', { d: 'M7.5 17h3' }],
  ],
  sun: [
    ['circle', { cx: 9, cy: 9, r: 3.5 }],
    ...[
      'M9 1v2',
      'M9 15v2',
      'M1 9h2',
      'M15 9h2',
      'M3.3 3.3l1.4 1.4',
      'M13.3 13.3l1.4 1.4',
      'M3.3 14.7l1.4-1.4',
      'M13.3 4.7l1.4-1.4',
    ].map((d) => ['path', { d }]),
  ],
};

const SVG_ATTRS = {
  viewBox: '0 0 18 18',
  width: '18',
  height: '18',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': '1.6',
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
};

function setAttrs(node, attrs) {
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}

function iconNode(doc, id) {
  const svg = setAttrs(doc.createElementNS(SVG_NS, 'svg'), SVG_ATTRS);
  for (const [tag, attrs] of ICONS[id] ?? []) {
    svg.append(setAttrs(doc.createElementNS(SVG_NS, tag), attrs));
  }
  return svg;
}

function markNode(doc, explore, mark) {
  const span = doc.createElement('span');
  span.className = 'explore-mark';
  span.dataset.mark = mark.id;
  span.style.setProperty('--f', String(markFraction(explore, mark.temperature)));
  const tick = doc.createElement('span');
  tick.className = 'explore-tick';
  span.append(iconNode(doc, mark.id), tick);
  return span;
}

export function createExploreMarks({ doc, explore }) {
  const element = doc.createElement('div');
  element.className = 'explore-marks';
  element.setAttribute('aria-hidden', 'true');
  const nodes = explore.marks.map((mark) => {
    const node = markNode(doc, explore, mark);
    element.append(node);
    return { id: mark.id, node };
  });
  let last = { visible: [], near: null };

  function update(temperature, done) {
    const visible = visibleMarks(explore.marks, done);
    const near = nearMark(explore.marks, temperature, done);
    for (const { id, node } of nodes) {
      node.hidden = !visible.some((mark) => mark.id === id);
      node.classList.toggle('near', id === near?.id);
    }
    last = { visible: visible.map((mark) => mark.id), near: near?.id ?? null };
  }

  return {
    element,
    update,
    state() {
      return { visible: [...last.visible], near: last.near };
    },
  };
}
