import { element, button } from './chapter-views.js';
import { SUPPORTED } from '../i18n/lang.js';

function langButton(doc, t, current, onChoose, code) {
  const node = button(doc, t(`settings.lang.${code}`), () => {
    if (code !== current()) onChoose(code);
  });
  node.setAttribute('lang', code);
  node.dataset.lang = code;
  node.setAttribute('aria-pressed', String(code === current()));
  return node;
}

export function languagePair({ doc, t, current, onChoose }) {
  const group = element(doc, 'div', null, 'lang-pair');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', t('settings.language'));
  group.append(...SUPPORTED.map((code) => langButton(doc, t, current, onChoose, code)));
  return group;
}

function soundButton(doc, t, settings, onChange) {
  const node = button(doc, t(settings.soundOn() ? 'settings.soundOn' : 'settings.soundOff'), () => {
    settings.chooseSound(!settings.soundOn());
    onChange('sound-toggle');
  });
  node.id = 'sound-toggle';
  node.setAttribute('aria-pressed', String(settings.soundOn()));
  return node;
}

function motionNodes(doc, t, settings, onChange) {
  const system = settings.motionSystem();
  const node = button(doc, t('settings.motion'), () => {
    if (system) return;
    settings.chooseMotion(settings.motionReduced() ? null : 'reduce');
    onChange('motion-toggle');
  });
  node.id = 'motion-toggle';
  node.setAttribute('aria-pressed', String(settings.motionReduced()));
  if (!system) return [node];
  node.setAttribute('aria-disabled', 'true');
  node.setAttribute('aria-describedby', 'motion-note');
  const note = element(doc, 'p', 'motion-note', 'settings-note');
  note.textContent = t('settings.motionSystem');
  return [node, note];
}

export function settingsSection({ doc, t, settings, onChange }) {
  const section = element(doc, 'div', null, 'settings-section');
  const heading = element(doc, 'h2');
  heading.textContent = t('settings.title');
  const label = element(doc, 'p', null, 'settings-label');
  label.textContent = t('settings.language');
  const pair = languagePair({ doc, t, current: settings.lang, onChoose: settings.chooseLang });
  section.append(
    heading,
    soundButton(doc, t, settings, onChange),
    ...motionNodes(doc, t, settings, onChange),
    label,
    pair,
  );
  return section;
}
