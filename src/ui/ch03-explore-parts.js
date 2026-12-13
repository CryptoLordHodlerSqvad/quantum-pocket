import { DEG } from '../chapters/ch03.js';
import { svgElement } from './chart.js';
import { element, button } from './chapter-views.js';
import { TOP_VIEW } from './ch03-tracks.js';

const { foilX, centreY, ring } = TOP_VIEW;
const SCREEN_HALF_DEG = 6;
const SCOPE_LENGTH = 14;

export function metalGroup(doc, t, metals, onPick) {
  const group = element(doc, 'div', 'explore-metals', 'ch03-metals');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', t('ch03.metal.group'));
  const buttons = metals.map(({ id, key }) => {
    const node = button(doc, t(key), () => onPick(id));
    node.dataset.metal = id;
    return node;
  });
  group.append(...buttons);
  return { group, buttons };
}

function stepButton(doc, { id, label, onTap }, text) {
  const node = button(doc, text, onTap);
  node.id = id;
  node.setAttribute('aria-label', label);
  return node;
}

export function stepRow(doc, { less, more, range }) {
  const row = element(doc, 'div', null, 'explore-row');
  row.append(stepButton(doc, less, '−'), range, stepButton(doc, more, '+'));
  return row;
}

function polar(radius, deg) {
  const angle = deg * DEG;
  return { x: foilX + radius * Math.cos(angle), y: centreY - radius * Math.sin(angle) };
}

function setLine(line, from, to) {
  line.setAttribute('x1', from.x.toFixed(1));
  line.setAttribute('y1', from.y.toFixed(1));
  line.setAttribute('x2', to.x.toFixed(1));
  line.setAttribute('y2', to.y.toFixed(1));
}

export function screenMarker(doc) {
  const marker = svgElement(doc, 'g');
  marker.append(
    svgElement(doc, 'line', { class: 'ch03-screen' }),
    svgElement(doc, 'line', { class: 'ch03-scope' }),
  );
  return marker;
}

export function placeScreen(marker, angleDeg) {
  const [screen, scope] = marker.children;
  setLine(
    screen,
    polar(ring, angleDeg - SCREEN_HALF_DEG),
    polar(ring, angleDeg + SCREEN_HALF_DEG),
  );
  setLine(scope, polar(ring, angleDeg), polar(ring + SCOPE_LENGTH, angleDeg));
}
