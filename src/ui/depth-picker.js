import { DEPTHS } from '../i18n/t.js';
import { formatNumber } from '../i18n/format.js';
import { linesInRange, HYDROGEN } from '../engine/hydrogen.js';
import { element, button } from './chapter-views.js';

const SERIES_LOWER_LEVEL = 2;

function sampleParams(lang, [minNm, maxNm]) {
  const lines = linesInRange(SERIES_LOWER_LEVEL, minNm, maxNm, HYDROGEN);
  return {
    count: lines.length,
    lines: lines.map(({ nm }) => formatNumber(lang, Math.round(nm))).join(', '),
  };
}

export function createDepthPicker({
  doc,
  t,
  current,
  onChoose,
  soundOn: initialSoundOn = true,
  onSound,
  visible,
  sample = null,
  onOpen,
  onDismiss,
}) {
  const lang = doc.documentElement.lang;
  const params = sampleParams(lang, visible);
  const currentDepth = () => current() ?? DEPTHS[0];
  let soundOn = initialSoundOn;

  function sampleText(depth) {
    if (sample) return t(sample.key, { depth, params: sample.params ?? {} });
    return t('depth.sample', { depth, params });
  }

  const label = element(doc, 'button', 'depth-label');
  label.type = 'button';
  label.setAttribute('aria-haspopup', 'dialog');
  label.setAttribute('aria-controls', 'depth-panel');
  label.addEventListener('click', () => open());
  const panel = element(doc, 'div', 'depth-panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.hidden = true;
  doc.getElementById('app').append(panel);

  function labelNode() {
    label.textContent = t(`depth.${currentDepth()}`);
    return label;
  }

  function cards() {
    const group = element(doc, 'div', null, 'depth-cards');
    const heading = element(doc, 'h2');
    heading.textContent = t('depth.choose');
    const note = element(doc, 'p', null, 'depth-note');
    note.textContent = t('depth.change');
    group.append(heading, ...DEPTHS.map((depth) => card(depth)), note);
    return group;
  }

  function panelContent() {
    const group = cards();
    group.append(soundToggle());
    return group;
  }

  function soundToggle() {
    const key = soundOn ? 'settings.soundOn' : 'settings.soundOff';
    const node = button(doc, t(key), toggleSound);
    node.id = 'sound-toggle';
    node.setAttribute('aria-pressed', String(soundOn));
    return node;
  }

  function toggleSound() {
    soundOn = !soundOn;
    onSound(soundOn);
    panel.replaceChildren(panelContent());
    panel.querySelector('#sound-toggle').focus();
  }

  function card(depth) {
    const node = button(doc, '', () => choose(depth));
    node.className = 'depth-card';
    node.dataset.depth = depth;
    node.setAttribute('aria-pressed', String(depth === currentDepth()));
    const name = element(doc, 'strong');
    name.textContent = t(`depth.${depth}`);
    const sampleNode = element(doc, 'span');
    sampleNode.textContent = sampleText(depth);
    node.replaceChildren(name, sampleNode);
    return node;
  }

  function choose(depth) {
    const wasOpen = !panel.hidden;
    onChoose(depth);
    if (wasOpen) dismiss();
  }

  function dismiss() {
    if (onDismiss) onDismiss();
    else close();
  }

  function open() {
    panel.replaceChildren(panelContent());
    panel.hidden = false;
    onOpen?.();
    panel.querySelector('[aria-pressed="true"]')?.focus();
  }

  function close() {
    const wasOpen = !panel.hidden;
    panel.hidden = true;
    if (wasOpen) label.focus();
  }

  panel.addEventListener('click', (event) => {
    if (event.target === panel) dismiss();
  });
  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) dismiss();
  });

  return { cards, label: labelNode, panel, close };
}
