import { createShellMenu } from './shell-menu.js';
import { createTimeline } from './timeline.js';
import { element, button } from './chapter-views.js';
import { SUPPORTED } from '../i18n/lang.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgNode(doc, tag, attrs) {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
}

function globeIcon(doc) {
  const icon = svgNode(doc, 'svg', { viewBox: '0 0 20 20', width: '20', height: '20', 'aria-hidden': 'true', class: 'globe' });
  const stroke = { fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5' };
  icon.append(
    svgNode(doc, 'circle', { cx: '10', cy: '10', r: '8', ...stroke }),
    svgNode(doc, 'ellipse', { cx: '10', cy: '10', rx: '3.5', ry: '8', ...stroke }),
    svgNode(doc, 'line', { x1: '2', y1: '10', x2: '18', y2: '10', ...stroke }),
  );
  return icon;
}

function createHeader({ doc, t, lang, chooseLang }) {
  const header = element(doc, 'header', 'home-header');
  const title = element(doc, 'h1', null, 'home-title');
  title.textContent = t('app.title');
  const other = SUPPORTED.find((code) => code !== lang);
  const langButton = button(doc, '', () => chooseLang(other));
  langButton.id = 'lang-toggle';
  langButton.setAttribute('lang', other);
  const label = element(doc, 'span');
  label.textContent = t('settings.lang.' + other);
  langButton.append(globeIcon(doc), label);
  header.append(title, langButton);
  return header;
}

export function createHome({ doc, t, chapter, lang, chooseLang, shell, hasLab, openChapter, openQubit, openLab }) {
  const menu = createShellMenu(doc, [
    { id: 'qubit-entry', label: t('action.qubit'), onClick: openQubit },
  ]);
  const timeline = createTimeline({ doc, t, chapter, onOpen: openChapter });
  menu.prepend(timeline.element);
  menu.prepend(createHeader({ doc, t, lang, chooseLang }));

  function show(snapshot) {
    menu.hidden = false;
    timeline.update(snapshot);
    if (hasLab) shell.setMainAction(t('action.lab'), openLab);
    else shell.hideMainAction();
  }

  function hide() {
    menu.hidden = true;
  }

  return Object.freeze({ show, hide });
}
