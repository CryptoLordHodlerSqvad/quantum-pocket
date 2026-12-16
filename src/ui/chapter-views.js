import { lawCurve } from '../chapters/ch01.js';
import { moreButton } from './more.js';
import { stepFor, clampToAxis } from './predict-axis.js';
import { curveThumb, unknownThumb } from './thumbs.js';
import { characterView } from './character-view.js';
import { element, text } from './view-parts.js';
import { hypothesisCard } from './hypothesis-card.js';
import { skipsStory, storyLink, storySkip } from './story-skip.js';

export { element, button, text } from './view-parts.js';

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

export function ghostOf(chapter, prediction, earlier = false) {
  if (typeof prediction === 'number' && chapter.prediction.axis) {
    const ghost = { mark: { temperature: chapter.prediction.axis.temperature, value: prediction } };
    return earlier ? { ...ghost, earlier: true } : ghost;
  }
  const choice = chapter.prediction.choices.find((c) => c.id === prediction);
  const hypothesis = chapter.hypotheses.find((h) => h.id === choice?.hypothesis);
  if (!earlier || !hypothesis) return hypothesis;
  return { ...hypothesis, earlier: true };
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
