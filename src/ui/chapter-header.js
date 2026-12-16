import { element, button } from './chapter-views.js';
import { stepOf } from '../state/progress.js';

export const STEP_TOTAL = 3;

export function createChapterHeader({ doc, t, chapter, picker, onBack }) {
  const header = element(doc, 'header', null, 'chapter-header');
  const heading = element(doc, 'h1');
  heading.textContent = t(chapter.title.key);
  const nav = element(doc, 'div', null, 'chapter-nav');
  const back = button(doc, t('action.back'), onBack);
  back.id = 'chapter-back';
  nav.append(back);
  const bar = element(doc, 'div', null, 'chapter-bar');
  const stepLine = element(doc, 'p', 'chapter-step');
  bar.append(stepLine, picker.label());
  header.append(nav, heading, bar);

  return {
    element: header,
    nav,
    bar,
    update(stage, tried = []) {
      const inBench = stage === 'hypotheses' && (tried.length > 0 || chapter.steps);
      const n = inBench ? stepOf('bench') : stepOf(stage);
      stepLine.textContent = t('chapter.stepOf', {
        params: { n, total: STEP_TOTAL, name: t(`chapter.step${n}`) },
      });
    },
  };
}
