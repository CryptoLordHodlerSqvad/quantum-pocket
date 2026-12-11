import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settingsSection } from '../../src/ui/settings-controls.js';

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

function section(settings) {
  return settingsSection({ doc, t, settings, onChange: () => {} });
}

function byId(root, id) {
  return root.children.find((child) => child.id === id);
}

function assertSwitch(node) {
  assert.equal(node.attributes.role, 'switch');
  assert.equal(node.className, 'switch');
  assert.equal(node.attributes['aria-pressed'], undefined);
  assert.deepEqual(
    node.children.map((child) => `${child.tagName}.${child.className}`),
    ['span.switch-label', 'span.switch-track'],
  );
  const [, track] = node.children;
  assert.equal(track.attributes['aria-hidden'], 'true');
  assert.equal(track.textContent, '');
}

test('both switches carry role switch, a track and no aria-pressed', () => {
  const root = section(settingsFake());
  assertSwitch(byId(root, 'sound-toggle'));
  assertSwitch(byId(root, 'motion-toggle'));
});

test('sound switch label is fixed whether sound is on or off', () => {
  const on = byId(section(settingsFake({ soundOn: () => true })), 'sound-toggle');
  const off = byId(section(settingsFake({ soundOn: () => false })), 'sound-toggle');
  assert.equal(on.children[0].textContent, 'settings.sound');
  assert.equal(off.children[0].textContent, 'settings.sound');
  assert.equal(on.attributes['aria-checked'], 'true');
  assert.equal(off.attributes['aria-checked'], 'false');
});

test('locked motion switch stays checked and disabled', () => {
  const root = section(settingsFake({ motionReduced: () => true, motionSystem: () => true }));
  const motion = byId(root, 'motion-toggle');
  assert.equal(motion.attributes['aria-checked'], 'true');
  assert.equal(motion.attributes['aria-disabled'], 'true');
});
