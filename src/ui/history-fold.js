import { element } from './view-parts.js';

export function foldHistory({ doc, t, view, keyFact, rest }) {
  const button = element(doc, 'button', 'chapter-history-more', 'more');
  button.type = 'button';
  button.textContent = t('action.sources');
  button.setAttribute('aria-controls', rest.id);
  keyFact.after(button);
  button.after(rest);
  const lines = foldableLines(view, rest, []);
  const setOpen = (open) => {
    rest.hidden = !open;
    for (const line of lines) line.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  };
  setOpen(false);
  button.addEventListener('click', () => setOpen(rest.hidden));
}

const FOLDABLE = ['chapter-source', 'chapter-note'];

function foldableLines(node, rest, out) {
  for (const child of [...node.children]) {
    if (child === rest) continue;
    if (child.className.split(' ').some((name) => FOLDABLE.includes(name))) out.push(child);
    foldableLines(child, rest, out);
  }
  return out;
}
