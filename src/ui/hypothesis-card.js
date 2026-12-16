import { curveThumb } from './thumbs.js';
import { element, button } from './view-parts.js';
import { stamp as stampOf } from './stamp.js';
import { moreButton } from './more.js';
import { formulaNode } from './formula.js';
import { formulaShown } from '../chapters/formula-depth.js';
import { sourceFolded, sourceNode } from './card-source.js';

export function hypothesisCard(context, hypothesis) {
  const { doc, t, chapter, tried, onTest } = context;
  const discarded = tried.includes(hypothesis.id);
  const card = element(doc, 'article', null, discarded ? 'chapter-card discarded' : 'chapter-card');
  card.dataset.hypothesis = hypothesis.id;
  const title = element(doc, 'h3');
  title.textContent = t('chapter.person', {
    params: { person: hypothesis.person, year: String(hypothesis.year) },
  });
  const body = element(doc, 'p');
  body.textContent = t(hypothesis.key, { params: hypothesis.params ?? {} });
  const depth = typeof context.depth === 'function' ? context.depth() : null;
  const formula = formulaNode(doc, t, chapter, hypothesis.formula);
  const shownNow = formulaShown(depth, false);
  const shownOnRequest = !shownNow && formulaShown(depth, true);
  const folded = sourceFolded(depth);
  const source = sourceNode(doc, t, hypothesis.source, folded);
  const thumb = curveThumb(doc, t, chapter, hypothesis, context.aid.points(hypothesis.id));
  context.details.thumb(thumb, hypothesis.id);
  card.append(title, body, ...(formula && shownNow ? [formula] : []), thumb, ...(folded ? [] : [source]));
  if (discarded) {
    const stamp = stampOf(doc, t, false);
    const tested = element(doc, 'p', null, 'chapter-tested');
    tested.textContent = t('chapter.tested');
    card.append(stamp, tested);
  }
  card.append(button(doc, t(discarded ? 'action.testAgain' : 'action.test'), () => (discarded ? context.aid.retest(hypothesis.id) : onTest(hypothesis.id))));
  if (shownOnRequest) {
    card.append(moreButton({ doc, t, paragraph: body, key: hypothesis.key, params: hypothesis.params ?? {}, depth, formula }));
  }
  if (folded) card.append(source);
  return card;
}
