import { createChart } from './chart.js';
import { lawCurve } from '../chapters/ch01.js';
import { evenGrid } from '../chapters/spectrum.js';
import { moreButton } from './more.js';
import { stepFor, clampToAxis, createAxisPredict } from './predict-axis.js';

const THUMB = {
  width: 320,
  height: 120,
  y: [0, 1.8],
  margin: { left: 4, right: 4, top: 20, bottom: 20 },
};
const THUMB_SAMPLES = 64;

export function element(doc, tag, id, className) {
  const node = doc.createElement(tag);
  if (id) node.id = id;
  if (className) node.className = className;
  return node;
}

export function button(doc, label, onTap) {
  const node = element(doc, 'button');
  node.type = 'button';
  node.textContent = label;
  node.addEventListener('click', onTap);
  return node;
}

export function text(t, item) {
  return t(item.key, { params: item.params ?? {} });
}

function formulaText(chapter, id) {
  const formula = (chapter.formulas ?? []).find((entry) => entry.id === id);
  return formula?.text ?? '';
}

export function roundTo(value, digits) {
  return Number(value.toFixed(digits));
}

export function pointsText(t, shown, total) {
  return t('chapter.points', { params: { count: shown, total } });
}

export function pointsInto(node, t, shown, total, roll = false) {
  const text = pointsText(t, shown, total);
  const digits = String(shown);
  const at = text.indexOf(digits);
  if (at < 0) {
    node.textContent = text;
    return;
  }
  const doc = node.ownerDocument;
  const digit = element(doc, 'span', null, roll ? 'count-digit roll' : 'count-digit');
  digit.textContent = digits;
  const reel = element(doc, 'span', null, 'count-reel');
  reel.append(digit);
  node.replaceChildren(text.slice(0, at), reel, text.slice(at + digits.length));
}

export function curveData(experiment, lawName, temperatures) {
  return lawCurve(lawName, experiment, temperatures).map(({ temperature, value }) => ({
    x: temperature,
    y: value,
  }));
}

export function hypothesisOf(chapter, id) {
  return chapter.hypotheses.find((h) => h.id === id);
}

export function restoredPrediction(chapter, saved) {
  if (typeof saved !== 'number') return saved;
  const { axis } = chapter.prediction;
  return axis ? clampToAxis(axis, saved) : null;
}

export function ghostOf(chapter, prediction) {
  if (typeof prediction === 'number' && chapter.prediction.axis) {
    return { mark: { temperature: chapter.prediction.axis.temperature, value: prediction } };
  }
  const choice = chapter.prediction.choices.find((c) => c.id === prediction);
  return chapter.hypotheses.find((h) => h.id === choice?.hypothesis);
}

function curveThumb(doc, t, chapter, hypothesis, size, points = []) {
  const { experiment } = chapter;
  const temperatures = experiment.temperatures;
  const chart = createChart({
    doc,
    x: [temperatures[0], temperatures.at(-1)],
    ...size,
    labels: { x: t('chapter.thumbX'), y: t('chapter.thumbY') },
    decorative: true,
    className: 'chart chart-thumb',
  });
  const grid = evenGrid(temperatures[0], temperatures.at(-1), THUMB_SAMPLES);
  chart.setCurve(hypothesis.id, curveData(experiment, hypothesis.formula, grid), 'curve-hypothesis');
  for (const point of points) {
    chart.addPoint({ x: point.temperature, y: point.value, sigma: point.sigma });
  }
  return chart.element;
}

function hypothesisCard(context, hypothesis, points) {
  const { doc, t, chapter, tried, onTest } = context;
  const discarded = tried.includes(hypothesis.id);
  const card = element(doc, 'article', null, discarded ? 'chapter-card discarded' : 'chapter-card');
  card.dataset.hypothesis = hypothesis.id;
  const title = element(doc, 'h3');
  title.textContent = t('chapter.person', {
    params: { person: hypothesis.person, year: String(hypothesis.year) },
  });
  const body = element(doc, 'p');
  const params = { ...(hypothesis.params ?? {}), formula: formulaText(chapter, hypothesis.formula) };
  body.textContent = t(hypothesis.key, { params });
  const source = element(doc, 'p', null, 'chapter-source');
  source.textContent = t('chapter.source', { params: { source: hypothesis.source } });
  const thumb = curveThumb(doc, t, chapter, hypothesis, THUMB, points);
  context.details.thumb(thumb, hypothesis.id);
  card.append(title, body, thumb, source);
  if (discarded) {
    const stamp = element(doc, 'p', null, 'chapter-stamp');
    stamp.textContent = t('chapter.notHolds');
    card.append(stamp);
  }
  card.append(button(doc, t('action.test'), () => onTest(hypothesis.id)));
  return card;
}

function choiceButton(context, choice) {
  const { doc, t, chapter, onPick } = context;
  const node = element(doc, 'button', null, 'chapter-choice');
  node.type = 'button';
  node.dataset.choice = choice.id;
  const hypothesis = chapter.hypotheses.find((h) => h.id === choice.hypothesis);
  if (hypothesis) {
    const thumb = curveThumb(doc, t, chapter, hypothesis, THUMB);
    context.details.thumb(thumb, `choice:${choice.id}`);
    node.append(thumb);
  }
  const label = element(doc, 'span');
  label.textContent = text(t, choice);
  node.append(label);
  node.addEventListener('click', () => onPick(choice.id));
  return node;
}

export function readView({ doc, t, chapter, depth, picker, details }) {
  const view = element(doc, 'div');
  const intro = element(doc, 'p', 'chapter-intro');
  intro.textContent = text(t, chapter.intro);
  const picked = depth();
  const more = moreButton({
    doc,
    t,
    paragraph: intro,
    key: chapter.intro.key,
    params: chapter.intro.params,
    depth: picked,
    source: chapter.intro.source,
  });
  const problem = element(doc, 'h2', 'chapter-problem');
  problem.textContent = text(t, chapter.problem);
  if (picked === null) {
    view.append(picker.cards(), intro, more, problem);
  } else {
    view.append(details.year(chapter), intro, more, problem);
  }
  return view;
}

export function hypothesesView(context) {
  const { doc, chapter } = context;
  const points = context.aid.points();
  const view = element(doc, 'div');
  const cards = element(doc, 'div', 'chapter-cards');
  cards.append(
    ...chapter.hypotheses
      .filter((hypothesis) => hypothesis.view === 'then')
      .map((hypothesis) => hypothesisCard(context, hypothesis, points)),
  );
  view.append(context.aid.view(), cards);
  return view;
}

export function predictView(context) {
  const { doc, t, chapter } = context;
  const depth = context.depth();
  if (stepFor(chapter.prediction.axis, depth) !== null) {
    return createAxisPredict({ doc, t, chapter, depth, onPick: context.onPick }).element;
  }
  const view = element(doc, 'div');
  const prompt = element(doc, 'p');
  prompt.textContent = t(chapter.prediction.prompt ?? 'chapter.predict');
  view.append(prompt, ...chapter.prediction.choices.map((choice) => choiceButton(context, choice)));
  return view;
}
