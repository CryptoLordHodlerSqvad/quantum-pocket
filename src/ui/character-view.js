import { answerOf } from '../chapters/characters.js';
import { loadAnswer, saveAnswer } from '../state/characters.js';
import { safeStorage } from '../state/storage.js';
import { svgElement } from './chart.js';
import { element, button, text } from './view-parts.js';

export function characterState(chapter, storage) {
  const characters = chapter.characters;
  if (characters === undefined) return null;
  const answer = loadAnswer(storage, chapter);
  return {
    screen: characters.screen,
    speaker: characters.speaker,
    line: characters.line.key,
    quote: characters.quote.key,
    answers: characters.answers.map((item) => item.id),
    answer,
    reply: answer === null ? null : answerOf(chapter, answer).reply.key,
  };
}

export function portrait(doc, t, characters) {
  const svg = svgElement(doc, 'svg', {
    class: 'character-portrait',
    viewBox: characters.sketch.viewBox,
    role: 'img',
    'aria-label': t(characters.portrait),
    focusable: 'false',
  });
  svg.append(...characters.sketch.paths.map((d) => svgElement(doc, 'path', { d })));
  return svg;
}

function speech(doc, t, body) {
  const node = element(doc, 'p');
  const label = element(doc, 'span', null, 'visually-hidden');
  label.textContent = t('characters.reconstructed');
  node.append(label, doc.createTextNode(body));
  return node;
}

function quoteFigure(doc, t, quote) {
  const figure = element(doc, 'figure', 'character-quote', 'character-quote');
  const label = element(doc, 'span', null, 'visually-hidden');
  label.textContent = t('characters.quoted');
  const block = element(doc, 'blockquote');
  const words = element(doc, 'p');
  words.textContent = t(quote.key);
  block.append(words);
  const by = element(doc, 'figcaption', null, 'chapter-source');
  by.textContent = t(quote.by);
  const parts = [label, block];
  if (quote.grade !== 'documented') {
    const told = element(doc, 'p', null, 'chapter-source');
    told.textContent = t('chapter.told');
    parts.push(told);
  }
  figure.append(...parts, by);
  return figure;
}

function answerButtons(doc, t, answers, onChoose) {
  const group = element(doc, 'div', 'character-answers', 'character-answers');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-labelledby', 'character-line');
  group.append(
    ...answers.map((answer) => {
      const node = button(doc, t(answer.key), () => onChoose(answer.id));
      node.id = `character-answer-${answer.id}`;
      node.dataset.answer = answer.id;
      return node;
    }),
  );
  return group;
}

function exchange(context, id, onChange) {
  const { doc, t, chapter } = context;
  const answer = answerOf(chapter, id);
  const player = element(doc, 'p', 'character-player', 'character-player');
  player.textContent = t(answer.key);
  const replyBox = element(doc, 'div', 'character-reply', 'character-balloon');
  replyBox.setAttribute('tabindex', '-1');
  replyBox.append(speech(doc, t, text(t, answer.reply)));
  const change = button(doc, t('action.changeAnswer'), onChange);
  change.id = 'character-change';
  return [player, replyBox, change];
}

export function characterView(context) {
  const { doc, t, chapter } = context;
  const characters = chapter.characters;
  if (characters?.screen !== 'hypotheses') return null;
  const storage = context.storage ?? safeStorage();
  const section = element(doc, 'section', 'character', 'character');
  section.setAttribute('aria-labelledby', 'character-name');
  const focusIn = (selector) => section.querySelector(selector)?.focus({ preventScroll: true });
  let current = loadAnswer(storage, chapter);

  function choose(id) {
    current = id;
    saveAnswer(storage, chapter, id);
    draw();
    focusIn('#character-reply');
  }

  function change() {
    current = null;
    saveAnswer(storage, chapter, null);
    draw();
    focusIn(`#character-answer-${characters.answers[0].id}`);
  }

  function draw() {
    const head = element(doc, 'div', null, 'character-head');
    const name = element(doc, 'p', 'character-name', 'character-name');
    name.textContent = t(characters.name);
    head.append(portrait(doc, t, characters), name);
    const line = element(doc, 'div', 'character-line', 'character-balloon');
    line.append(speech(doc, t, t(characters.line.key)));
    const legend = element(doc, 'p', 'character-legend', 'chapter-source character-legend');
    legend.textContent = t('characters.legend');
    const middle =
      current === null
        ? [answerButtons(doc, t, characters.answers, choose)]
        : exchange(context, current, change);
    section.replaceChildren(head, line, quoteFigure(doc, t, characters.quote), ...middle, legend);
  }

  draw();
  return section;
}
