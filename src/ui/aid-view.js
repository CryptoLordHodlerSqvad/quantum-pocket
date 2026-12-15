import { element, button } from './chapter-views.js';
import { aidLevel } from '../game/aid-ladder.js';
import { kindOf } from '../chapters/kinds.js';

export function createAid({ doc, t, chapter, tried, seed, refresh }) {
  let asked = false;
  let shown = false;
  let woken = false;
  let lineNode = null;

  function line(level, isWoken) {
    const node = element(doc, 'p', 'chapter-aid-line');
    node.setAttribute('role', 'status');
    if (level > 0) {
      node.textContent = t(`${chapter.id}.ladder.point`);
    } else {
      node.textContent = isWoken ? t(`${chapter.id}.ladder.idle`) : t('chapter.choose');
      node.setAttribute('data-reserve', t(`${chapter.id}.ladder.idle`));
    }
    lineNode = node;
    return node;
  }

  function quote() {
    const node = element(doc, 'div', 'aid-quote', 'chapter-aid-quote');
    node.hidden = !asked;
    const words = element(doc, 'p');
    words.textContent = t(`${chapter.id}.ladder.ask`);
    const by = element(doc, 'p', null, 'chapter-source');
    by.textContent = t(`${chapter.id}.ladder.askBy`);
    const parts = [words, by];
    if (chapter.ladder?.grade !== 'documented') {
      const told = element(doc, 'p', null, 'chapter-source');
      told.textContent = t('chapter.told');
      parts.push(told);
    }
    node.append(...parts);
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

  function showMe() {
    shown = true;
    refresh();
    doc.getElementById('aid-shown')?.focus({ preventScroll: true });
  }

  function showControls() {
    if (shown) {
      const note = element(doc, 'p', 'aid-shown');
      note.textContent = t('chapter.showMe');
      note.setAttribute('tabindex', '-1');
      return [note];
    }
    const show = button(doc, t('action.showMe'), showMe);
    show.id = 'aid-show';
    return [show];
  }

  return Object.freeze({
    reset() {
      asked = false;
      shown = false;
      woken = false;
    },
    wake() {
      if (aidLevel(tried) > 0 || woken) return false;
      woken = true;
      if (lineNode) lineNode.textContent = t(`${chapter.id}.ladder.idle`);
      return true;
    },
    sleep() {
      woken = false;
    },
    state() {
      return { level: aidLevel(tried), asked, shown };
    },
    points(id) {
      return shown || tried.includes(id) ? kindOf(chapter).points(chapter, seed) : [];
    },
    retest(id) {
      tried.push(id);
      refresh();
      const line = doc.getElementById('chapter-aid-line');
      if (line) line.setAttribute('tabindex', '-1');
      doc.getElementById('chapter-aid')?.scrollIntoView({ block: 'start' });
      line?.focus({ preventScroll: true });
    },
    view() {
      const level = aidLevel(tried);
      const node = element(doc, 'div', 'chapter-aid');
      node.append(line(level, woken));
      if (level >= 2) node.append(...askControls());
      if (level >= 3) node.append(...showControls());
      return node;
    },
  });
}
