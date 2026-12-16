import { keepFocusIn } from './focus-trap.js';
import { element, button } from './view-parts.js';

export const INTRO_PAGES = Object.freeze(['who', 'loop', 'time']);

export function createIntro({ doc, t, onEnd }) {
  const section = element(doc, 'section', 'intro');
  section.setAttribute('role', 'dialog');
  section.setAttribute('aria-modal', 'true');
  section.setAttribute('aria-label', t('intro.label'));
  section.hidden = true;
  const title = element(doc, 'h2', 'intro-title');
  const text = element(doc, 'p', 'intro-text');
  const skip = button(doc, t('action.skip'), () => end());
  skip.id = 'intro-skip';
  const next = button(doc, '', () => advance());
  next.id = 'intro-next';
  const actions = element(doc, 'div', null, 'intro-actions');
  actions.append(skip, next);
  const content = element(doc, 'div', null, 'intro-content');
  content.append(title, text, actions);
  section.append(content);
  doc.body.append(section);

  let index = null;

  function showPage() {
    const page = INTRO_PAGES[index];
    title.textContent = t(`intro.${page}.title`);
    text.textContent = t(`intro.${page}`);
    next.textContent = t(index === INTRO_PAGES.length - 1 ? 'action.start' : 'action.next');
  }

  function open() {
    index = 0;
    showPage();
    section.hidden = false;
    next.focus();
  }

  function advance() {
    if (index === INTRO_PAGES.length - 1) return end();
    index += 1;
    showPage();
  }

  function end() {
    if (index === null) return;
    index = null;
    section.hidden = true;
    onEnd();
  }

  function state() {
    return { open: index !== null, page: index === null ? null : INTRO_PAGES[index] };
  }

  keepFocusIn(doc, section, () => index !== null);
  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') end();
  });

  return Object.freeze({ open, state });
}
