import { createShellMenu } from './shell-menu.js';
import { createTimeline, pickChapter } from './timeline.js';
import { element, button } from './chapter-views.js';
import { SUPPORTED } from '../i18n/lang.js';
import { chapterStatus, snapshotOf } from '../state/progress.js';
import { dismissBoot } from './boot.js';
import { isJourneyEarned } from '../state/journey.js';
import { setStyle } from './screen-style.js';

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

export function mainActionKey(snapshot) {
  const status = chapterStatus(snapshot);
  if (status === 'new') return 'action.start';
  return status === 'done' ? 'action.explore' : 'action.resume';
}

function createLabs({ doc, t, hasLab, openQubit, openLab }) {
  const section = element(doc, 'section', 'home-labs');
  const label = element(doc, 'p', 'home-labs-label', 'home-labs-label');
  label.textContent = t('home.labs');
  section.setAttribute('aria-labelledby', 'home-labs-label');
  const row = element(doc, 'div', null, 'home-labs-row');
  if (hasLab) row.append(labButton(doc, t('action.lab'), openLab, 'lab-entry'));
  row.append(labButton(doc, t('action.qubit'), openQubit, 'qubit-entry'));
  section.append(label, row);
  return section;
}

function labButton(doc, label, onTap, id) {
  const node = button(doc, label, onTap);
  node.id = id;
  return node;
}

export function mainActionOf({ t, playable, snapshot, id, others = {} }) {
  const target = pickChapter(playable, snapshot, id, others);
  if (!target) return null;
  const key = mainActionKey(snapshotOf({ chapter: id, snapshot, others }, target.id));
  const label =
    playable.length < 2
      ? t(key)
      : t('action.chapter', { params: { action: t(key), year: String(target.chapter.year) } });
  return { id: target.id, label };
}

export function createHome({ doc, t, chapters, lang, chooseLang, shell, hasLab, openChapter, openEnd, openQubit, openLab, onHowToPlay, depth }) {
  const menu = createShellMenu(doc, []);
  const playable = chapters.filter((entry) => !entry.coming);
  const timeline = createTimeline({ doc, t, chapters, onOpen: openChapter });
  const journey = button(doc, t('action.journey'), () => openEnd());
  journey.id = 'journey-entry';
  const what = element(doc, 'p', 'home-what');
  what.textContent = t('home.what');
  const howToPlay = button(doc, t('action.howToPlay'), () => onHowToPlay());
  howToPlay.id = 'how-to-play';
  const order = element(doc, 'p', 'home-order', 'home-order');
  order.textContent = t('home.order');
  const story = element(doc, 'p', 'home-story');
  story.textContent = t('home.story');
  menu.append(
    createHeader({ doc, t, lang, chooseLang }),
    journey,
    what,
    howToPlay,
    order,
    story,
    timeline.element,
    createLabs({ doc, t, hasLab, openQubit, openLab }),
  );

  function show(progress) {
    const id = progress.chapter ?? playable[0]?.id;
    menu.hidden = false;
    const others = progress.others ?? {};
    journey.hidden = !isJourneyEarned(progress, playable.map((entry) => entry.id));
    const guided = depth() === 'explorer';
    order.hidden = !guided || playable.length < 2;
    story.hidden = guided || playable.length < 2;
    timeline.update(progress.snapshot, id, others, guided);
    const action = mainActionOf({ t, playable, snapshot: progress.snapshot, id, others });
    if (action) shell.setMainAction(action.label, () => openChapter(action.id));
    setStyle(menu, 'story');
    setStyle(doc.getElementById('main-action'), 'story');
    dismissBoot(doc);
  }

  function hide() {
    menu.hidden = true;
    setStyle(menu, null);
    setStyle(doc.getElementById('main-action'), null);
  }

  return Object.freeze({ show, hide });
}
