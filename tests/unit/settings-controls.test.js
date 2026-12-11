import { test } from 'node:test';
import assert from 'node:assert/strict';
import { languagePair, settingsSection } from '../../src/ui/settings-controls.js';

class FakeElement {
  constructor(tag) {
    this.tagName = tag;
    this.id = '';
    this.className = '';
    this.textContent = '';
    this.children = [];
    this.attributes = {};
    this.dataset = {};
    this.type = '';
    this.handlers = {};
  }

  append(...nodes) {
    this.children.push(...nodes);
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  getAttribute(name) {
    return this.attributes[name] ?? null;
  }

  addEventListener(type, handler) {
    this.handlers[type] = handler;
  }

  click() {
    this.handlers.click?.();
  }

  get nextElementSibling() {
    const parent = this.parent;
    return parent?.children[parent.children.indexOf(this) + 1] ?? null;
  }
}

const doc = {
  createElement: (tag) => new FakeElement(tag),
};

function withParents(node) {
  for (const child of node.children) {
    child.parent = node;
    withParents(child);
  }
  return node;
}

const t = (key) => key;

function settingsFake(overrides = {}) {
  return {
    soundOn: () => true,
    chooseSound: () => {},
    motionReduced: () => false,
    motionSystem: () => false,
    chooseMotion: () => {},
    lang: () => 'it',
    chooseLang: () => {},
    ...overrides,
  };
}

function section(settings, onChange = () => {}) {
  return withParents(settingsSection({ doc, t, settings, onChange }));
}

function byId(root, id) {
  return root.children.find((child) => child.id === id);
}

test('languagePair renders one pressed button per language', () => {
  const calls = [];
  const pair = languagePair({ doc, t, current: () => 'it', onChoose: (code) => calls.push(code) });
  assert.equal(pair.className, 'lang-pair');
  assert.equal(pair.attributes.role, 'group');
  assert.equal(pair.attributes['aria-label'], 'settings.language');
  const [it, en] = pair.children;
  assert.deepEqual(pair.children.map((b) => b.dataset.lang), ['it', 'en']);
  assert.equal(it.attributes.lang, 'it');
  assert.equal(en.attributes.lang, 'en');
  assert.equal(it.textContent, 'settings.lang.it');
  assert.equal(en.textContent, 'settings.lang.en');
  assert.equal(it.attributes['aria-pressed'], 'true');
  assert.equal(en.attributes['aria-pressed'], 'false');
  it.click();
  assert.deepEqual(calls, []);
  en.click();
  assert.deepEqual(calls, ['en']);
});

test('settingsSection lists heading, sound, motion, language label and pair', () => {
  const root = section(settingsFake());
  assert.equal(root.className, 'settings-section');
  assert.deepEqual(
    root.children.map((child) => `${child.tagName}${child.id ? '#' + child.id : ''}${child.className ? '.' + child.className : ''}`),
    ['h2', 'button#sound-toggle.switch', 'button#motion-toggle.switch', 'p.settings-label', 'div.lang-pair'],
  );
  assert.equal(root.children[0].textContent, 'settings.title');
});

test('motion switch toggles reduce motion when the system does not ask', () => {
  const calls = [];
  const changes = [];
  const root = section(settingsFake({ chooseMotion: (next) => calls.push(next) }), (id) => changes.push(id));
  const motion = byId(root, 'motion-toggle');
  assert.equal(motion.attributes['aria-checked'], 'false');
  assert.equal(motion.attributes['aria-disabled'], undefined);
  motion.click();
  assert.deepEqual(calls, ['reduce']);
  assert.deepEqual(changes, ['motion-toggle']);
});

test('motion switch clears a forced reduce motion', () => {
  const calls = [];
  const root = section(settingsFake({ motionReduced: () => true, chooseMotion: (next) => calls.push(next) }));
  const motion = byId(root, 'motion-toggle');
  assert.equal(motion.attributes['aria-checked'], 'true');
  motion.click();
  assert.deepEqual(calls, [null]);
});

test('motion switch is locked and explained when the system asks for reduced motion', () => {
  const calls = [];
  const changes = [];
  const root = section(
    settingsFake({ motionReduced: () => true, motionSystem: () => true, chooseMotion: (next) => calls.push(next) }),
    (id) => changes.push(id),
  );
  const motion = byId(root, 'motion-toggle');
  assert.equal(motion.attributes['aria-checked'], 'true');
  assert.equal(motion.attributes['aria-disabled'], 'true');
  assert.equal(motion.attributes['aria-describedby'], 'motion-note');
  const note = motion.nextElementSibling;
  assert.equal(note.id, 'motion-note');
  assert.equal(note.textContent, 'settings.motionSystem');
  motion.click();
  assert.deepEqual(calls, []);
  assert.deepEqual(changes, []);
});

test('sound switch shows its state and toggles through chooseSound', () => {
  const calls = [];
  const changes = [];
  const root = section(
    settingsFake({ chooseSound: (on) => calls.push(on) }),
    (id) => changes.push(id),
  );
  const sound = byId(root, 'sound-toggle');
  assert.equal(sound.children[0].textContent, 'settings.sound');
  assert.equal(sound.attributes['aria-checked'], 'true');
  sound.click();
  assert.deepEqual(calls, [false]);
  assert.deepEqual(changes, ['sound-toggle']);
});
