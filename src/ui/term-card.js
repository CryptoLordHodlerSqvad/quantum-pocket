import { termKey } from '../i18n/terms.js';

const BLOCK = ['p', 'li', 'dd', 'blockquote', 'figcaption'].join(', ');

function element(doc, tag, className, text) {
  const node = doc.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function buildCard(doc, t, term) {
  const card = element(doc, 'div', 'term-card', '');
  card.id = 'term-card';
  card.setAttribute('role', 'group');
  card.setAttribute('aria-labelledby', 'term-card-word');
  const word = element(doc, 'p', 'term-card-word', term.textContent);
  word.id = 'term-card-word';
  const text = element(doc, 'p', 'term-card-text', t(termKey(term.dataset.term)));
  text.id = 'term-card-text';
  const close = element(doc, 'button', 'term-card-close', t('action.close'));
  close.type = 'button';
  card.append(word, text, close);
  return card;
}

const INLINE_DISPLAY = new Set(['inline', 'contents']);

function firstBoxAbove(el) {
  let node = el;
  while (INLINE_DISPLAY.has(getComputedStyle(node).display)) node = node.parentElement;
  return node;
}

function placeCard(card, term) {
  const block = term.closest(BLOCK) ?? firstBoxAbove(term.parentElement);
  if (block.localName === 'li') block.append(card);
  else block.after(card);
  card.scrollIntoView({ block: 'nearest' });
}

export function createTermCard({ doc, t }) {
  let term = null;
  let card = null;

  function detach() {
    if (term) {
      term.setAttribute('aria-expanded', 'false');
      term.removeAttribute('aria-controls');
      term.removeAttribute('aria-describedby');
    }
    card?.remove();
    term = null;
    card = null;
  }

  function open(button) {
    detach();
    term = button;
    card = buildCard(doc, t, button);
    term.setAttribute('aria-expanded', 'true');
    term.setAttribute('aria-controls', 'term-card');
    term.setAttribute('aria-describedby', 'term-card-text');
    placeCard(card, term);
  }

  function close(focus) {
    const target = term;
    detach();
    if (focus && target?.isConnected) target.focus();
  }

  function toggle(button) {
    if (button === term) close(true);
    else open(button);
  }

  function sync() {
    if (term && !term.isConnected) detach();
  }

  return { toggle, close, sync };
}
