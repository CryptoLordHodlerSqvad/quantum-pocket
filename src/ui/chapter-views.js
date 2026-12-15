import { lawCurve } from '../chapters/ch01.js';
import { moreButton } from './more.js';
import { stepFor, clampToAxis } from './predict-axis.js';
import { curveThumb, unknownThumb } from './thumbs.js';
import { characterView } from './character-view.js';
import { element, button, text } from './view-parts.js';
import { stamp as stampOf } from './stamp.js';
import { skipsStory, storyLink, storySkip } from './story-skip.js';

export { element, button, text } from './view-parts.js';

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

function hypothesisCard(context, hypothesis) {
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
  const thumb = curveThumb(doc, t, chapter, hypothesis, context.aid.points(hypothesis.id));
  context.details.thumb(thumb, hypothesis.id);
  card.append(title, body, thumb, source);
  if (discarded) {
    const stamp = stampOf(doc, t, false);
    const tested = element(doc, 'p', null, 'chapter-tested');
    tested.textContent = t('chapter.tested');
    card.append(stamp, tested);
  }
  card.append(button(doc, t(discarded ? 'action.testAgain' : 'action.test'), () => (discarded ? context.aid.retest(hypothesis.id) : onTest(hypothesis.id))));
  return card;
}

function choiceButton(context, choice) {
  const { doc, t, chapter, onPick } = context;
  const node = element(doc, 'button', null, 'chapter-choice');
  node.type = 'button';
  node.dataset.choice = choice.id;
  const hypothesis = hypothesisOf(chapter, choice.hypothesis);
  const thumb = hypothesis
    ? curveThumb(doc, t, chapter, hypothesis)
    : unknownThumb(doc, t, chapter);
  context.details.thumb(thumb, `choice:${choice.id}`);
  node.append(thumb);
  const label = element(doc, 'span');
  label.textContent = text(t, choice);
  node.append(label);
  node.addEventListener('click', () => onPick(choice.id));
  return node;
}

function textChoice(context, choice) {
  const { doc, t, onPick } = context;
  const node = element(doc, 'button', null, 'chapter-choice choice-text');
  node.type = 'button';
  node.dataset.choice = choice.id;
  const label = element(doc, 'span');
  label.textContent = text(t, choice);
  node.append(label);
  node.addEventListener('click', () => onPick(choice.id));
  return node;
}

function choiceNodes(context, choices) {
  const named = choices.filter((choice) => choice.hypothesis !== null).length;
  return choices.map((choice) =>
    named >= 3 && choice.hypothesis === null
      ? textChoice(context, choice)
      : choiceButton(context, choice),
  );
}

export function readView({ doc, t, chapter, depth, picker, details, onSkip, known = () => [] }) {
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
    view.append(...(skipsStory(picked) ? [storySkip(doc, t, onSkip)] : []), details.year(chapter), ...known(), intro, more, problem);
  }
  return view;
}

export function hypothesesView(context) {
  const { doc, chapter, depth, onStory } = context;
  const view = element(doc, 'div');
  const back = typeof depth === 'function' && skipsStory(depth()) ? [storyLink(doc, context.t, onStory)] : [];
  const cards = element(doc, 'div', 'chapter-cards');
  cards.append(
    ...chapter.hypotheses
      .filter((hypothesis) => hypothesis.view === 'then')
      .map((hypothesis) => hypothesisCard(context, hypothesis)),
  );
  const character = characterView(context);
  view.append(...back, context.aid.view(), cards, ...(character ? [character] : []));
  return view;
}

function choiceView(context, note) {
  const { doc, t, chapter } = context;
  const view = element(doc, 'div');
  const prompt = element(doc, 'p');
  prompt.textContent = t(chapter.prediction.prompt ?? 'chapter.predict');
  view.append(note, prompt, ...choiceNodes(context, chapter.prediction.choices));
  return view;
}

export function predictView(context) {
  const { doc, t, chapter } = context;
  const depth = context.depth();
  const note = element(doc, 'p', 'chapter-predict-note');
  note.textContent = t('chapter.predictNote');
  if (stepFor(chapter.prediction.axis, depth) === null) return choiceView(context, note);
  const view = context.createPredict({ doc, t, chapter, depth, onPick: context.onPick }).element;
  view.append(note);
  return view;
}
