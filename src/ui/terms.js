import { termPieces } from '../i18n/terms.js';
import { createTermCard } from './term-card.js';

const INERT = 'button, a, select, option, textarea, script, style, svg, summary, details, label, [aria-hidden="true"]';

function termButton(doc, piece) {
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'term';
  button.dataset.term = piece.id;
  button.setAttribute('aria-expanded', 'false');
  button.textContent = piece.text;
  return button;
}

function markTextNode(doc, node, index, lang) {
  if (!node.data.includes('*')) return;
  const pieces = termPieces(node.data, index, lang);
  const plain = pieces.map((piece) => piece.text).join('');
  if (node.parentElement?.closest(INERT)) {
    node.data = plain;
    return;
  }
  node.replaceWith(
    ...pieces.map((piece) => (piece.id === null ? doc.createTextNode(piece.text) : termButton(doc, piece))),
  );
}

function wireCard(doc, card) {
  const openCard = () => doc.getElementById('term-card');
  doc.addEventListener('click', (event) => {
    const term = event.target.closest('button.term');
    if (term) card.toggle(term);
    else if (event.target.closest('.term-card-close')) card.close(true);
  });
  doc.addEventListener(
    'pointerdown',
    (event) => {
      const panel = openCard();
      if (panel && !panel.contains(event.target) && !event.target.closest('button.term')) card.close(false);
    },
    { capture: true },
  );
  doc.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || !openCard()) return;
      card.close(true);
      event.stopPropagation();
    },
    { capture: true },
  );
}

export function observeTerms({ doc, t, index, lang }) {
  const card = createTermCard({ doc, t });
  wireCard(doc, card);
  const mark = (node) => markTextNode(doc, node, index, lang);

  function markTree(root) {
    const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const texts = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) texts.push(node);
    texts.forEach(mark);
  }

  function markAdded(node) {
    if (node.nodeType === Node.TEXT_NODE) mark(node);
    else if (node.nodeType === Node.ELEMENT_NODE) markTree(node);
  }

  markTree(doc.body);
  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'characterData') mark(record.target);
      record.addedNodes.forEach(markAdded);
    }
    card.sync();
  }).observe(doc.body, { childList: true, subtree: true, characterData: true });
}
