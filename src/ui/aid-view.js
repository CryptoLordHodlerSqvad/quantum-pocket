import { element, button } from './chapter-views.js';
import { aidLevel } from '../game/aid-ladder.js';

export function createAid({ doc, t, chapter, tried }) {
  let asked = false;

  function line(level) {
    const node = element(doc, 'p', 'chapter-aid-line');
    node.textContent = level === 0 ? t('chapter.choose') : t(`${chapter.id}.ladder.point`);
    return node;
  }

  function quote() {
    const node = element(doc, 'div', 'aid-quote', 'chapter-aid-quote');
    node.hidden = !asked;
    const words = element(doc, 'p');
    words.textContent = t(`${chapter.id}.ladder.ask`);
    const by = element(doc, 'p', null, 'chapter-source');
    by.textContent = t(`${chapter.id}.ladder.askBy`);
    const told = element(doc, 'p', null, 'chapter-source');
    told.textContent = t('chapter.told');
    node.append(words, by, told);
    return node;
  }

  function askControls() {
    const body = quote();
    const ask = button(doc, t('action.ask', { params: { name: t(`${chapter.id}.ladder.askName`) } }), () => {
      asked = !asked;
      ask.setAttribute('aria-expanded', String(asked));
      body.hidden = !asked;
    });
    ask.id = 'aid-ask';
    ask.setAttribute('aria-expanded', String(asked));
    ask.setAttribute('aria-controls', 'aid-quote');
    return [ask, body];
  }

  return Object.freeze({
    reset() {
      asked = false;
    },
    state() {
      return { level: aidLevel(tried), asked };
    },
    view() {
      const level = aidLevel(tried);
      const node = element(doc, 'div', 'chapter-aid');
      node.append(line(level));
      if (level >= 2) node.append(...askControls());
      return node;
    },
  });
}
