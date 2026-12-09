import { INITIAL_STATE, orbitalName, step } from './orbital-state.js';
import { energyEv, HYDROGEN, radialNodes } from '../engine/hydrogen.js';

const KEYS = ['n', 'l', 'm'];
const LABEL_KEYS = { n: 'lab.labelN', l: 'lab.labelL', m: 'lab.labelM' };
const TURN_RAD = Math.PI / 6;
const ENERGY_DECIMALS = 1000;

export function explainValues({ n, l }) {
  return {
    nodes: radialNodes(n, l).length,
    energy: Math.round(energyEv(n, HYDROGEN) * ENERGY_DECIMALS) / ENERGY_DECIMALS,
  };
}

export function createLab({ doc, t, names, onChange, onRotate, onBack }) {
  const section = doc.createElement('section');
  section.id = 'lab';
  section.hidden = true;

  const header = doc.createElement('div');
  header.className = 'lab-header';
  const heading = doc.createElement('h2');
  heading.textContent = t('lab.title');
  header.append(heading, actionButton(t('action.back'), t('action.back'), onBack));
  const nameRow = doc.createElement('div');
  nameRow.className = 'lab-name-row';
  const title = doc.createElement('p');
  title.id = 'lab-name';
  const explain = doc.createElement('p');
  explain.id = 'lab-explain';
  const width = doc.createElement('p');
  width.id = 'lab-width';
  const points = doc.createElement('p');
  points.id = 'lab-points';

  let state = INITIAL_STATE;
  const rows = KEYS.map((key) => buildRow(key));
  const turns = doc.createElement('div');
  turns.className = 'lab-turns';
  const left = actionButton('\u27F2', t('lab.rotateLeft'), () => onRotate(-TURN_RAD, 0));
  left.dataset.turn = 'left';
  const right = actionButton('\u27F3', t('lab.rotateRight'), () => onRotate(TURN_RAD, 0));
  right.dataset.turn = 'right';
  turns.append(left, right);
  nameRow.append(title, turns);
  section.append(
    header,
    nameRow,
    ...rows.map((row) => row.element),
    explain,
    width,
    points,
  );
  doc.getElementById('app').append(section);
  new ResizeObserver(() => {
    requestAnimationFrame(writeHeight);
  }).observe(section);

  function writeHeight() {
    const h = Math.ceil(section.getBoundingClientRect().height);
    doc.documentElement.style.setProperty('--lab-h', `${h}px`);
  }

  function buildRow(key) {
    const element = doc.createElement('div');
    element.className = 'lab-row';
    element.dataset.key = key;
    const name = t(LABEL_KEYS[key]);
    const label = doc.createElement('span');
    label.className = 'lab-label';
    label.textContent = name;
    const minus = actionButton('\u2212', t('lab.decrease', { params: { name } }), () =>
      change(key, -1),
    );
    const value = doc.createElement('span');
    value.className = 'lab-value';
    const plus = actionButton('+', t('lab.increase', { params: { name } }), () =>
      change(key, 1),
    );
    element.append(label, minus, value, plus);
    return { key, element, minus, value, plus };
  }

  function actionButton(text, label, onTap) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', onTap);
    return button;
  }

  function change(key, delta) {
    state = step(state, key, delta);
    render();
    onChange({ ...state });
  }

  function showPoints(count) {
    points.textContent = t('lab.points', { params: { count } });
  }

  function render() {
    title.textContent = orbitalName(state, names);
    explain.textContent = t('lab.explain', {
      depth: 'explorer',
      params: explainValues(state),
    });
    for (const row of rows) {
      const { key } = row;
      row.value.textContent = String(state[key]);
      row.minus.disabled = step(state, key, -1)[key] === state[key];
      row.plus.disabled = step(state, key, 1)[key] === state[key];
    }
  }

  render();

  return Object.freeze({
    open() {
      section.hidden = false;
      doc.documentElement.classList.add('lab-open');
    },
    close() {
      section.hidden = true;
      doc.documentElement.classList.remove('lab-open');
    },
    setPoints(count) {
      showPoints(count);
    },
    setViewWidth(value) {
      width.textContent = t('lab.viewWidth', { params: { width: value } });
    },
    state() {
      return { ...state };
    },
  });
}
