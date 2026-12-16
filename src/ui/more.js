import { DEPTHS } from '../i18n/t.js';

export function moreButton({ doc, t, paragraph, key, params = {}, depth, source = null, formula = null }) {
  let level = depth ?? DEPTHS[0];
  let shown = t(key, { depth: level, params });
  let detail = null;
  let sourced = false;
  let formulaAdded = false;
  const node = doc.createElement('button');
  node.type = 'button';
  node.className = 'more';
  node.textContent = t('action.more');

  function nextLevel() {
    return DEPTHS.slice(DEPTHS.indexOf(level) + 1).find((d) => t(key, { depth: d, params }) !== shown) ?? null;
  }

  function showDetail(text) {
    if (!detail) {
      detail = doc.createElement('p');
      detail.className = 'more-detail';
      paragraph.after(detail);
      if (formula) {
        detail.after(formula);
        formulaAdded = true;
      }
    }
    detail.textContent = text;
  }

  function showSource() {
    const line = doc.createElement('p');
    line.className = 'chapter-source';
    line.textContent = t('chapter.source', { params: { source } });
    (formulaAdded ? formula : (detail ?? paragraph)).after(line);
    sourced = true;
  }

  function hasMore() {
    return nextLevel() !== null || (Boolean(source) && !sourced);
  }

  function deepen() {
    const next = nextLevel();
    if (next !== null) {
      level = next;
      shown = t(key, { depth: level, params });
      showDetail(shown);
    } else if (source && !sourced) {
      showSource();
    }
    node.hidden = !hasMore();
  }

  node.hidden = !hasMore();
  node.addEventListener('click', deepen);
  return node;
}
