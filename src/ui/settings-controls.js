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

function switchButton(doc, t, { id, key, on, onTap }) {
  const node = button(doc, '', onTap);
  node.id = id;
  node.className = 'switch';
  node.setAttribute('role', 'switch');
  node.setAttribute('aria-checked', String(on));
  const label = element(doc, 'span', null, 'switch-label');
  label.textContent = t(key);
  const track = element(doc, 'span', null, 'switch-track');
  track.setAttribute('aria-hidden', 'true');
  node.append(label, track);
  return node;
}

function soundButton(doc, t, settings, onChange) {
  return switchButton(doc, t, {
    id: 'sound-toggle',
    key: 'settings.sound',
    on: settings.soundOn(),
    onTap: () => {
      settings.chooseSound(!settings.soundOn());
      onChange('sound-toggle');
    },
  });
}

function motionNodes(doc, t, settings, onChange) {
  const system = settings.motionSystem();
  const node = switchButton(doc, t, {
    id: 'motion-toggle',
    key: 'settings.motion',
    on: settings.motionReduced(),
    onTap: () => {
      if (system) return;
      settings.chooseMotion(settings.motionReduced() ? null : 'reduce');
      onChange('motion-toggle');
    },
  });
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
