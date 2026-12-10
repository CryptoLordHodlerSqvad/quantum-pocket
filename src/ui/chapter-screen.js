import { element, button, readView, hypothesesView, predictView, roundTo, pointsText } from './chapter-views.js';
import { natureChart, natureView, verdictView, verdictState, historyView } from './chapter-result.js';
import { createFrameLoop } from './chapter-clock.js';
import { createDepthPicker } from './depth-picker.js';
import { mainActionFor } from './chapter-actions.js';
import { createExplore } from './chapter-explore.js';
import { measurePoints, judge } from '../chapters/ch01.js';

const POINT_INTERVAL = 700;

function idleRun() {
  return { points: [], clock: 0, shown: 0, measured: [], paused: false, verdict: null, chart: null };
}

export function createChapterScreen({ doc, t, chapter, seed, depth, chooseDepth, visible, colours }) {
  const section = element(doc, 'section', 'chapter');
  section.hidden = true;
  const picker = createDepthPicker({ doc, t, current: depth, onChoose: chooseDepth, visible, sample: { key: `${chapter.id}.depthSample` } });
  const { experiment } = chapter;
  const total = experiment.temperatures.length;

  let stage = 'read';
  let hypothesis = null;
  let prediction = null;
  let run = idleRun();
  const tried = [];
  const explore = createExplore({ doc, t, chapter, colours });
  const loop = createFrameLoop({ step: advance, running });

  const header = element(doc, 'div', null, 'lab-header');
  const heading = element(doc, 'h1');
  heading.textContent = t(chapter.title.key);
  header.append(heading, picker.label(), button(doc, t('action.back'), () => history.back()));
  const stageBox = element(doc, 'div', 'chapter-stage');
  let onMain = () => goTo('hypotheses');
  const mainAction = button(doc, '', () => onMain());
  mainAction.id = 'chapter-action';
  section.append(header, stageBox, mainAction);
  doc.getElementById('app').append(section);

  const context = { doc, t, chapter, tried, onTest, onPick, depth, picker };
  const handlers = { toHypotheses: () => goTo('hypotheses'), togglePause, toExplore: () => goTo('explore'), toHistory: () => goTo('history'), retry };

  function goTo(next) {
    stage = next;
    render();
  }

  function onTest(id) {
    hypothesis = id;
    goTo('predict');
  }

  function onPick(id) {
    prediction = id;
    enterNature();
  }

  function chosenHypothesis() {
    return chapter.hypotheses.find((h) => h.id === hypothesis);
  }

  function ghostHypothesis() {
    const choice = chapter.prediction.choices.find((c) => c.id === prediction);
    return chapter.hypotheses.find((h) => h.id === choice?.hypothesis);
  }

  function enterNature() {
    run = { ...idleRun(), points: measurePoints(experiment, seed) };
    run.chart = natureChart({ doc, t, chapter, chosen: chosenHypothesis(), ghost: ghostHypothesis() });
    stage = 'nature';
    render();
    loop.schedule();
  }

  function enterVerdict() {
    const { holds, worst } = judge(run.points, chosenHypothesis().formula, experiment);
    run.verdict = verdictState({ holds, worst });
    if (!holds) tried.push(hypothesis);
    goTo('verdict');
  }

  function retry() {
    prediction = null;
    goTo('hypotheses');
  }

  function togglePause() {
    run.paused = !run.paused;
    loop.reset();
    updateMain();
    loop.schedule();
  }

  function render() {
    stageBox.replaceChildren(stageView());
    updateMain();
  }

  function stageView() {
    if (stage === 'read') return readView(context);
    if (stage === 'hypotheses') return hypothesesView(context);
    if (stage === 'predict') return predictView(context);
    if (stage === 'nature') {
      return natureView({
        doc,
        t,
        chapter,
        chart: run.chart,
        chosen: chosenHypothesis(),
        ghost: ghostHypothesis(),
        shown: run.shown,
      });
    }
    if (stage === 'verdict') {
      return verdictView({
        doc,
        t,
        chapter,
        chart: run.chart,
        chosen: chosenHypothesis(),
        verdict: run.verdict,
      });
    }
    if (stage === 'explore') return explore.view();
    return historyView({ doc, t, chapter });
  }

  function updateMain() {
    const action = mainActionFor(stage, run, handlers);
    mainAction.hidden = !action;
    if (action) {
      mainAction.textContent = t(action.key);
      onMain = action.handler;
    }
  }

  function running() {
    return stage === 'nature' && !run.paused && !section.hidden;
  }

  function showPoint(point) {
    run.chart.addPoint({ x: point.temperature, y: point.value, sigma: point.sigma });
    run.measured.push(roundTo(point.value, 4));
    run.shown += 1;
    doc.getElementById('chapter-count').textContent = pointsText(t, run.shown, total);
  }

  function advance(ms) {
    if (!running()) return;
    run.clock += ms;
    while (run.shown < total && run.clock >= (run.shown + 1) * POINT_INTERVAL) {
      showPoint(run.points[run.shown]);
    }
    if (run.clock >= (total + 1) * POINT_INTERVAL) enterVerdict();
  }

  return Object.freeze({
    open() {
      stage = 'read';
      hypothesis = null;
      prediction = null;
      run = idleRun();
      render();
      section.hidden = false;
    },
    close() {
      picker.close();
      section.hidden = true;
    },
    refresh() {
      picker.label();
      render();
    },
    state() {
      return {
        chapter: chapter.id,
        stage,
        hypothesis,
        prediction,
        tried: [...tried],
        points: run.shown,
        total,
        paused: run.paused,
        measured: [...run.measured],
        verdict: run.verdict,
        explore: explore.state(),
      };
    },
    advance,
  });
}
