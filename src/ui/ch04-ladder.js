import { formatTimes } from './predict-axis.js';
import { ladderLevels, jumpOf, orbitRadii } from '../chapters/ch04-levels.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const LADDER = { x1: 72, x2: 248, jumpX: 160, base: 200, span: 184 };
const ORBIT = { cx: 160, cy: 116, radius: 96, nucleusRadius: 3 };
const ARROW = { half: 4, height: 6 };

function svgElement(doc, tag, attributes) {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function svgText(doc, text, attributes) {
  const node = svgElement(doc, 'text', attributes);
  node.textContent = text;
  return node;
}

function svgRoot(doc, label) {
  return svgElement(doc, 'svg', {
    viewBox: '0 0 320 220',
    role: 'img',
    'aria-label': label,
    class: 'ch04-drawing',
  });
}

function activeClass(base, n, upper, lower) {
  return n === upper || n === lower ? `${base} active` : base;
}

function levelY(height) {
  return LADDER.base - height * LADDER.span;
}

function levelLabels(doc, t, lang, level) {
  const { n, energy } = level;
  const y = levelY(level.height) + 4;
  return [
    svgText(doc, t('ch04.level', { params: { n } }), { x: 8, y }),
    svgText(doc, t('ch04.energy', { params: { energy: formatTimes(lang, energy, 2) } }), {
      x: 312,
      y,
      'text-anchor': 'end',
    }),
  ];
}

function jumpArrow(doc, y) {
  const { half, height } = ARROW;
  const { jumpX } = LADDER;
  return svgElement(doc, 'path', {
    d: `M${jumpX - half} ${y - height} H${jumpX + half} L${jumpX} ${y} Z`,
    class: 'ladder-jump',
  });
}

export function ladderSvg(doc, t, { upper, lower, lang }) {
  const levels = ladderLevels(upper);
  const jump = jumpOf(upper, lower);
  const label = t('ch04.jump', {
    params: {
      upper,
      lower,
      energy: formatTimes(lang, jump.energy, 2),
      nm: formatTimes(lang, jump.nm, 1),
    },
  });
  const svg = svgRoot(doc, label);
  for (const { n, height } of levels) {
    const y = levelY(height);
    svg.append(
      svgElement(doc, 'line', {
        x1: LADDER.x1,
        y1: y,
        x2: LADDER.x2,
        y2: y,
        class: activeClass('ladder-level', n, upper, lower),
      }),
    );
  }
  const at = (n) => levels.find((level) => level.n === n);
  for (const n of new Set([1, lower, upper])) svg.append(...levelLabels(doc, t, lang, at(n)));
  const fromY = levelY(at(upper).height);
  const toY = levelY(at(lower).height);
  svg.append(
    svgElement(doc, 'line', {
      x1: LADDER.jumpX,
      y1: fromY,
      x2: LADDER.jumpX,
      y2: toY,
      class: 'ladder-jump',
    }),
    jumpArrow(doc, toY),
  );
  return svg;
}

function circle(doc, cx, cy, r, className) {
  return svgElement(doc, 'circle', { cx, cy, r, class: className });
}

export function orbitsSvg(doc, t, { upper, lower }) {
  const label = t('ch04.orbitsLabel');
  const svg = svgRoot(doc, label);
  const radii = orbitRadii(upper);
  const { cx, cy, radius } = ORBIT;
  const pointOn = (n) => {
    const offset = radii.find((orbit) => orbit.n === n).r * radius * Math.SQRT1_2;
    return { x: cx + offset, y: cy - offset };
  };
  for (const { n, r } of radii) {
    svg.append(circle(doc, cx, cy, r * radius, activeClass('orbit', n, upper, lower)));
  }
  svg.append(circle(doc, cx, cy, ORBIT.nucleusRadius, 'orbit-nucleus'));
  const from = pointOn(upper);
  const to = pointOn(lower);
  svg.append(
    svgElement(doc, 'line', { x1: from.x, y1: from.y, x2: to.x, y2: to.y, class: 'ladder-jump' }),
    svgText(doc, label, { x: 8, y: 16 }),
  );
  return svg;
}
