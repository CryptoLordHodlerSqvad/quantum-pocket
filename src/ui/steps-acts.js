import { runStep, overlayRuns, displayValue } from '../chapters/steps.js';
import { stepChart, drawPoints, drawLaw, POINT_DELAY_MS } from './steps-chart.js';
import { resultBlock } from './steps-result.js';
import { stamp } from './stamp.js';
import { element, button } from './view-parts.js';

const BETS = ['yes', 'no', 'unknown'];

function textElement(doc, tag, id, value, className = null) {
  const node = element(doc, tag, id, className);
  node.textContent = value;
  return node;
}

function askNode(act) {
  const { doc, t, chapter, step } = act;
  return textElement(doc, 'p', 'step-ask', t(`${chapter.id}.step.${step.id}.ask`, { params: step.params ?? {} }));
}

function legendNode(act) {
  const { doc, t, chapter, step } = act;
  return textElement(doc, 'p', null, t(`${chapter.id}.step.curve.${step.law}`), 'legend-hypothesis');
}

function betButtons(act, onPick) {
  const { doc, t, chapter } = act;
  return BETS.map((bet) => {
    const node = button(doc, t(`${chapter.id}.step.bet.${bet}`), () => onPick(bet));
    node.setAttribute('data-bet', bet);
    return node;
  });
}

function pickBet(act) {
  return (bet) => {
    act.s.bet = bet;
    act.s.phase = 'result';
    act.onChange();
  };
}

function resultNode(act, fields) {
  const { doc, t, chapter, step, depth, last, onNext, onDone } = act;
  return resultBlock({ doc, t, chapter, step, depth, last, onNext, onDone, ...fields });
}

function betNodes(act) {
  const { doc, t, chapter, step, seed, s } = act;
  const run = runStep(chapter, step, seed);
  const chart = stepChart({ doc, t, chapter, run });
  drawLaw(chart, run);
  const nodes = [chart.element, legendNode(act)];
  if (s.phase === 'result') {
    drawPoints(chart, run);
    nodes.push(resultNode(act, {
      holds: run.holds,
      bet: s.bet,
      stamped: true,
      delay: run.points.length * POINT_DELAY_MS,
    }));
  } else {
    nodes.push(askNode(act), ...betButtons(act, pickBet(act)));
  }
  return nodes;
}

function pickValue(act, value) {
  const { chapter, step, seed, s } = act;
  s.used.push(value);
  s.chosen[step.id] = value;
  s.result = runStep(chapter, step, seed, value);
  if (!s.result.holds || s.used.length === step.vary.values.length) s.phase = 'result';
  act.onChange();
}

function valueButtons(act) {
  const { doc, t, chapter, step, s } = act;
  return step.vary.values.map((value) => {
    const label = step.vary.labelled === true
      ? t(`${chapter.id}.step.${step.id}.option.${value}`)
      : t(`${chapter.id}.step.${step.id}.option`, {
        params: { [step.vary.param]: displayValue(step, value) },
      });
    const node = button(doc, label, () => pickValue(act, value));
    node.setAttribute('data-value', String(value));
    node.disabled = s.used.includes(value);
    return node;
  });
}

function chooseNodes(act) {
  const { doc, t, chapter, step, s } = act;
  const nodes = [];
  if (s.result) {
    const chart = stepChart({ doc, t, chapter, run: s.result });
    drawPoints(chart, s.result);
    drawLaw(chart, s.result);
    nodes.push(chart.element, legendNode(act), stamp(doc, t, s.result.holds));
    if (s.phase === 'ask') {
      nodes.push(textElement(doc, 'p', 'step-holds', t(`${chapter.id}.step.${step.id}.holds`)));
    }
  }
  if (s.phase === 'ask') {
    nodes.push(askNode(act), ...valueButtons(act));
  } else {
    nodes.push(resultNode(act, { holds: s.result.holds, bet: null, stamped: false, delay: 0 }));
  }
  return nodes;
}

function benchNodes(act) {
  const { doc, t, chapter, step, onTest, s } = act;
  if (s.assembled) return betNodes(act);
  const go = button(doc, t(`${chapter.id}.step.${step.id}.go`), () => onTest(step.law));
  go.id = 'step-go';
  return [go];
}

function seriesNodes(act, run) {
  const { doc, t, chapter, s } = act;
  const series = textElement(doc, 'p', null, t(`${chapter.id}.step.series`, {
    params: { person: run.person, wavelength: run.value },
  }), 'step-series');
  const chart = stepChart({ doc, t, chapter, run });
  drawPoints(chart, run, false);
  const nodes = [series, chart.element];
  if (s.phase === 'result') {
    drawLaw(chart, run);
    nodes.push(legendNode(act), stamp(doc, t, run.holds));
    nodes.push(textElement(doc, 'p', null, t(`${chapter.id}.step.${run.holds ? 'seriesHolds' : 'seriesFails'}`, {
      params: { person: run.person },
    }), 'step-series-verdict'));
  }
  return nodes;
}

function overlayNodes(act) {
  const { chapter, step, seed, s } = act;
  const runs = overlayRuns(chapter, step, seed, s.chosen);
  const nodes = runs.flatMap((run) => seriesNodes(act, run));
  if (s.phase === 'ask') {
    nodes.push(askNode(act), ...betButtons(act, pickBet(act)));
  } else {
    nodes.push(resultNode(act, {
      holds: runs.every((run) => run.holds),
      bet: s.bet,
      stamped: false,
      delay: 0,
    }));
  }
  return nodes;
}

function argumentNode(act) {
  const { doc, t, chapter, step, depth } = act;
  return textElement(doc, 'p', 'step-argument', t(`${chapter.id}.step.${step.id}.argument`, {
    depth,
    params: step.params ?? {},
  }));
}

function sceneNodes(act) {
  return [argumentNode(act), resultNode(act, { holds: null, bet: null, stamped: false, delay: 0 })];
}

function paperNodes(act) {
  const { doc, t, chapter, step, depth, s } = act;
  if (s.phase === 'ask') return [askNode(act), ...betButtons(act, pickBet(act))];
  return [
    textElement(doc, 'p', 'step-paper', t('steps.paper'), 'step-paper'),
    textElement(doc, 'p', 'step-reported', t(`${chapter.id}.step.${step.id}.reported`, {
      depth,
      params: step.params ?? {},
    })),
    resultNode(act, { holds: step.paper.holds, bet: s.bet, stamped: true, delay: 0 }),
  ];
}

const ACTS = {
  bet: betNodes,
  choose: chooseNodes,
  bench: benchNodes,
  overlay: overlayNodes,
  scene: sceneNodes,
  paper: paperNodes,
};

/** Returns the nodes of the act part of one step screen, dispatching on `step.act`. */
export function actNodes(act) {
  return ACTS[act.step.act](act);
}
