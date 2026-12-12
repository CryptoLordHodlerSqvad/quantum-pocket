import { isChanged, turnStep, viewLimits, zoomStep } from './bench-view.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const SVG_ATTRS = {
  viewBox: '0 0 24 24',
  width: '24',
  height: '24',
  'aria-hidden': 'true',
  focusable: 'false',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': '2.25',
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
};
const ICONS = {
  left: ['M19 16a7 7 0 0 0-14 0', 'M2 13l3 3 3-3'],
  right: ['M5 16a7 7 0 0 1 14 0', 'M16 13l3 3 3-3'],
  reset: ['M5 12a7 7 0 1 0 2.05-4.95', 'M7 3.5v4h4'],
};
export const VIEW_BUTTONS = [
  { kind: 'left', className: 'bench-turn-left', icon: 'left', step: (v) => turnStep(v, -1) },
  { kind: 'out', className: 'bench-zoom-out', text: '\u2212', step: (v) => zoomStep(v, -1) },
  { kind: 'right', className: 'bench-turn-right', icon: 'right', step: (v) => turnStep(v, 1) },
  { kind: 'in', className: 'bench-zoom-in', text: '+', step: (v) => zoomStep(v, 1) },
  { kind: 'reset', className: 'bench-reset', icon: 'reset', hidden: true },
];

function createIcon(doc, paths) {
  const svg = doc.createElementNS(SVG_NS, 'svg');
  for (const [name, value] of Object.entries(SVG_ATTRS)) svg.setAttribute(name, value);
  for (const d of paths) {
    const path = doc.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

function createButton(doc, labels, spec, onPress) {
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = `bench-view-btn ${spec.className}`;
  button.setAttribute('aria-label', labels[spec.kind]);
  button.setAttribute('data-view', spec.kind);
  if (spec.text) button.textContent = spec.text;
  if (spec.icon) button.append(createIcon(doc, ICONS[spec.icon]));
  if (spec.hidden) button.hidden = true;
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-disabled') === 'true') return;
    onPress(spec.kind);
  });
  return button;
}

/** Bench view buttons: turn, zoom and reset; limits are shown with aria-disabled, never disabled. */
export function createViewButtons(doc, labels, onPress) {
  const element = doc.createElement('div');
  element.className = 'bench-view';
  element.setAttribute('role', 'group');
  element.setAttribute('aria-label', labels.group);
  element.addEventListener('pointerdown', (event) => event.stopPropagation());
  const buttons = {};
  for (const spec of VIEW_BUTTONS) {
    buttons[spec.kind] = createButton(doc, labels, spec, onPress);
    element.append(buttons[spec.kind]);
  }

  function update(view) {
    buttons.reset.hidden = !isChanged(view);
    for (const [kind, blocked] of Object.entries(viewLimits(view))) {
      buttons[kind].setAttribute('aria-disabled', String(blocked));
    }
  }

  return { element, update };
}
