import { createChamber } from './ch09-chamber.js';
import { element } from './chapter-views.js';
import { formatTimes } from './predict-axis.js';
import { gapParts, holdsParts } from './verdict-parts.js';
import { verdictLabel } from './stamp.js';
import { measurements } from '../chapters/ch09.js';
import { hypothesisPath, markPath } from '../chapters/ch09-track.js';

export function hasMark(ghost) {
  return typeof ghost?.mark?.value === 'number';
}

function hasOtherGhost(chosen, ghost) {
  return Boolean(ghost) && !hasMark(ghost) && ghost.id !== chosen.id;
}

export function photoChamber({ doc, chapter, chosen, ghost }) {
  const chamber = createChamber(doc, chapter, { id: 'ch09-chamber' });
  chamber.line('hypothesis', hypothesisPath(chapter, chosen.id), 'curve-hypothesis');
  if (hasMark(ghost)) {
    chamber.line('ghost', markPath(chapter, ghost.mark.value), 'curve-ghost mark');
  } else if (hasOtherGhost(chosen, ghost)) {
    chamber.line('ghost', hypothesisPath(chapter, ghost.id), 'curve-ghost');
  }
  return chamber;
}

export function readingText(t, lang, item) {
  if (item.id === 'length') {
    return t('ch09.reading.length', { params: { length: formatTimes(lang, item.value, 1) } });
  }
  const radius = formatTimes(lang, item.value, 1);
  return t(`ch09.reading.${item.id}`, { params: { radius } });
}

export function readingsList(doc, t, shown) {
  const lang = doc.documentElement.lang;
  const list = element(doc, 'ul', 'ch09-readings');
  for (const item of shown) {
    const li = element(doc, 'li');
    li.setAttribute('data-reading', item.id);
    li.textContent = readingText(t, lang, item);
    list.append(li);
  }
  return list;
}

export function countRow(doc, t, count) {
  const row = element(doc, 'p', 'chapter-count');
  row.textContent = t('ch09.measured', { params: { count } });
  return row;
}

function legends({ doc, t, chosen, ghost }) {
  const lang = doc.documentElement.lang;
  const mine = element(doc, 'p', null, 'legend-hypothesis');
  mine.textContent = t(`ch09.drawn.${chosen.id}`);
  const items = [mine];
  if (hasMark(ghost)) {
    const mark = element(doc, 'p', null, 'legend-ghost');
    mark.textContent = t('ch09.ghostMark', {
      params: { value: formatTimes(lang, ghost.mark.value, 1) },
    });
    items.push(mark);
  } else if (hasOtherGhost(chosen, ghost)) {
    const other = element(doc, 'p', null, 'legend-ghost');
    other.textContent = t('chapter.ghost');
    items.push(other);
  }
  return items;
}

function liveRegion(doc) {
  const live = element(doc, 'div', 'ch09-live', 'visually-hidden');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  return live;
}

function note(doc, t) {
  const line = element(doc, 'p', 'ch09-note');
  line.textContent = t('ch09.chamber.note');
  return line;
}

export function natureView({ doc, t, chamber, chosen, ghost, shown }) {
  const view = element(doc, 'div', 'chapter-nature');
  view.append(
    countRow(doc, t, shown.length),
    chamber.element,
    note(doc, t),
    readingsList(doc, t, shown),
    ...legends({ doc, t, chosen, ghost }),
    liveRegion(doc),
  );
  return view;
}

export function momentaLine(doc, t, verdict) {
  const lang = doc.documentElement.lang;
  const line = element(doc, 'p', 'ch09-momenta');
  const params = {
    below: formatTimes(lang, verdict.below, 1),
    above: formatTimes(lang, verdict.above, 1),
  };
  line.textContent = t('ch09.momenta', { params });
  return line;
}

export function gapText(t, lang, chosen, verdict) {
  if (chosen.id === 'electron') {
    const params = {
      above: formatTimes(lang, verdict.above, 1),
      below: formatTimes(lang, verdict.below, 1),
      gain: formatTimes(lang, verdict.gain, 1),
    };
    return t('ch09.gap.electron', { params });
  }
  const params = {
    kinetic: formatTimes(lang, verdict.kinetic, 2),
    range: formatTimes(lang, verdict.range, 2),
    length: formatTimes(lang, verdict.length, 1),
    times: formatTimes(lang, verdict.times, 0),
  };
  return t('ch09.gap.proton', { params });
}

export function verdictView({ doc, t, chapter, chamber, chosen, ghost, verdict, depth }) {
  const lang = doc.documentElement.lang;
  const view = element(doc, 'div');
  const outcome = verdict.outcome;
  const parts = verdict.holds
    ? holdsParts({ doc, t, chapter, depth, outcome })
    : gapParts({ doc, t, chapter, chosen, gap: gapText(t, lang, chosen, verdict), outcome });
  view.append(
    chamber.element,
    note(doc, t),
    readingsList(doc, t, measurements(chapter)),
    ...legends({ doc, t, chosen, ghost }),
    momentaLine(doc, t, verdict),
    verdictLabel(doc, t, chosen),
    ...parts,
  );
  return view;
}
