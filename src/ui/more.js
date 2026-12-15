import { DEPTHS } from '../i18n/t.js';

const DEEPEST = DEPTHS.at(-1);

export function moreButton({ doc, t, paragraph, key, params = {}, depth, source = null }) {
  let level = depth ?? DEPTHS[0];
  let sourced = false;
  const node = doc.createElement('button');
  node.type = 'button';
  node.className = 'more';
  node.textContent = t('action.more');

  function showSource() {
    const line = doc.createElement('p');
    line.className = 'chapter-source';
    line.textContent = t('chapter.source', { params: { source } });
    paragraph.after(line);
    sourced = true;
  }

  function deepen() {
    if (level !== DEEPEST) {
      level = DEPTHS[DEPTHS.indexOf(level) + 1];
      paragraph.textContent = t(key, { depth: level, params });
    } else if (source && !sourced) {
      showSource();
    }
    node.hidden = level === DEEPEST && (!source || sourced);
  }

  node.hidden = level === DEEPEST && !source;
  node.addEventListener('click', deepen);
  return node;
}
