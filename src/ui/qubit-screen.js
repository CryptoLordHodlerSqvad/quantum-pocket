import { H, X, rotationY } from '../engine/complex.js';
import { applyGate, measure, probability, createState } from '../engine/statevector.js';
import { createStream } from '../engine/rng.js';

const GATES = { H, X, R: rotationY(Math.PI / 3) };
const GATE_NAMES = { H: 'H', X: 'X', R: 'R60' };
const ROTATE_DEG = 60;
const START_STATE = '|0⟩';
const DECIMALS = 1000;
const HUNDRED = 100;
const OUTCOMES = [0, 1];

function roundTo3(value) {
  return Math.round(value * DECIMALS) / DECIMALS;
}

function preparedState(gates) {
  const state = createState(1);
  for (const gate of gates) applyGate(state, GATES[gate], 0);
  return state;
}

function probabilitiesOf(gates) {
  const state = preparedState(gates);
  return OUTCOMES.map((outcome) => probability(state, 0, outcome));
}

function element(doc, tag, id, className) {
  const node = doc.createElement(tag);
  if (id) node.id = id;
  if (className) node.className = className;
  return node;
}

function button(doc, text, onTap) {
  const node = element(doc, 'button');
  node.type = 'button';
  node.textContent = text;
  node.addEventListener('click', onTap);
  return node;
}

function barRow(doc) {
  const row = element(doc, 'div', null, 'qubit-row');
  const label = element(doc, 'p');
  const bar = element(doc, 'div', null, 'qubit-bar');
  const fill = element(doc, 'div', null, 'qubit-fill');
  bar.append(fill);
  row.append(label, bar);
  return { row, label, fill };
}

export function createQubitScreen({ doc, t, seed }) {
  const section = element(doc, 'section', 'qubit');
  section.hidden = true;

  let gates = [];
  let counts = [0, 0];
  let runs = 0;

  const header = element(doc, 'div', null, 'lab-header');
  const heading = element(doc, 'h2');
  heading.textContent = t('qubit.title');
  header.append(heading, button(doc, t('action.back'), () => history.back()));
  const circuit = element(doc, 'p', 'qubit-circuit');
  const gateButtons = ['H', 'X', 'R'].map((gate) => {
    const text = gate === 'R' ? t('qubit.rotate', { params: { angle: ROTATE_DEG } }) : gate;
    const node = button(doc, text, () => addGate(gate));
    node.dataset.gate = gate;
    return node;
  });
  const gateRow = element(doc, 'div', null, 'qubit-gates');
  gateRow.append(...gateButtons, button(doc, t('action.reset'), reset));

  const probabilityRows = OUTCOMES.map(() => barRow(doc));
  const countRows = OUTCOMES.map(() => barRow(doc));
  const measureRow = element(doc, 'div', null, 'qubit-gates');
  measureRow.append(
    button(doc, t('action.measure'), () => measureRuns(1)),
    button(doc, t('action.measureMany'), () => measureRuns(HUNDRED)),
  );
  const explain = element(doc, 'p', 'qubit-explain');
  function renderExplain() {
    explain.textContent = t('qubit.explain');
  }
  renderExplain();

  section.append(
    header,
    circuit,
    gateRow,
    ...probabilityRows.map((r) => r.row),
    measureRow,
    ...countRows.map((r) => r.row),
    explain,
  );
  doc.getElementById('app').append(section);

  function addGate(gate) {
    gates = [...gates, gate];
    resetCounts();
    render();
  }

  function reset() {
    gates = [];
    resetCounts();
    render();
  }

  function resetCounts() {
    counts = [0, 0];
    runs = 0;
  }

  function measureRuns(count) {
    const stream = createStream(seed, 'physics');
    const prepared = preparedState(gates);
    for (let i = 0; i < count; i += 1) {
      const copy = { n: prepared.n, amps: Float64Array.from(prepared.amps) };
      counts[measure(copy, 0, stream.at(runs))] += 1;
      runs += 1;
    }
    render();
  }

  function render() {
    const probs = probabilitiesOf(gates);
    circuit.textContent = [
      t('qubit.start', { params: { state: START_STATE } }),
      ...gates.map((gate) => GATE_NAMES[gate]),
    ].join(' → ');
    OUTCOMES.forEach((outcome) => {
      const { label, fill } = probabilityRows[outcome];
      label.textContent = t('qubit.probability', {
        params: { outcome, value: roundTo3(probs[outcome]) },
      });
      fill.style.width = `${probs[outcome] * 100}%`;
    });
    OUTCOMES.forEach((outcome) => {
      const { label, fill } = countRows[outcome];
      label.textContent = t('qubit.count', { params: { outcome, count: counts[outcome] } });
      fill.style.width = `${(counts[outcome] / Math.max(1, runs)) * 100}%`;
    });
  }

  render();

  return Object.freeze({
    open() {
      renderExplain();
      section.hidden = false;
    },
    close() {
      section.hidden = true;
    },
    state() {
      const [p0, p1] = probabilitiesOf(gates);
      return { screen: 'qubit', gates: [...gates], p0, p1, counts: [...counts], runs };
    },
  });
}
