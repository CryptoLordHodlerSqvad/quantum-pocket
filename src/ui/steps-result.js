import { betOutcome } from '../chapters/steps.js';
import { stamp } from './stamp.js';
import { moreButton } from './more.js';
import { element, button } from './view-parts.js';

function textNode(doc, tag, id, value) {
  const node = element(doc, tag, id);
  node.textContent = value;
  return node;
}

function todayParts(doc, t, chapter, step, depth) {
  const toggle = element(doc, 'button', 'step-today');
  toggle.type = 'button';
  toggle.textContent = t(`${chapter.id}.step.today`);
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'step-today-text');
  const text = textNode(doc, 'p', 'step-today-text', t(`${chapter.id}.step.${step.id}.today`, {
    depth,
    params: step.params ?? {},
  }));
  text.hidden = true;
  toggle.addEventListener('click', () => {
    text.hidden = !text.hidden;
    toggle.setAttribute('aria-expanded', String(!text.hidden));
  });
  return [toggle, text];
}

function reasonParts(doc, t, chapter, depth) {
  const reason = textNode(doc, 'p', 'step-reason', t(`${chapter.id}.wonder`));
  const more = moreButton({ doc, t, paragraph: reason, key: `${chapter.id}.wonder`, depth });
  return [reason, more];
}

export function resultBlock({ doc, t, chapter, step, depth, holds, bet, stamped, delay, last, onNext, onDone }) {
  const prefix = `${chapter.id}.step`;
  const block = element(doc, 'div', null, 'step-result');
  block.style.animationDelay = `${delay}ms`;
  const parts = [];
  if (stamped) parts.push(stamp(doc, t, holds));
  if (bet !== null) {
    parts.push(textNode(doc, 'p', 'step-bet-line', t(`${prefix}.bet.${betOutcome(bet, holds)}`)));
  }
  if (holds !== null) {
    parts.push(
      textNode(
        doc,
        'p',
        'step-conclusion',
        t(`${prefix}.${step.id}.${holds ? 'holds' : 'fails'}`, { depth, params: step.params ?? {} }),
      ),
    );
  }
  if (step.today) parts.push(...todayParts(doc, t, chapter, step, depth));
  if (last) parts.push(...reasonParts(doc, t, chapter, depth));
  const next = last
    ? button(doc, t('action.explore'), onDone)
    : button(doc, t('action.next'), onNext);
  next.id = 'step-next';
  parts.push(next);
  block.append(...parts);
  return block;
}
