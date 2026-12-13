import { element } from './chapter-views.js';
import { formatTimes } from './predict-axis.js';
import { rangeInput, textNode } from './explore-parts.js';
import { stepRow } from './ch03-explore-parts.js';
import { peakAngleDeg, wavelengthAngstrom } from '../chapters/ch07-scan.js';

export function voltagePicker({ doc, t, chapter, voltage, onPick }) {
  const lang = doc.documentElement.lang;
  const sweep = chapter.experiment.sweep;
  let current = voltage;

  function pick(next) {
    const value = Math.min(sweep.max, Math.max(sweep.min, next));
    if (value !== current) onPick(value);
  }

  const range = rangeInput(doc, sweep, sweep.step, pick);
  range.id = 'ch07-voltage';
  const label = textNode(doc, 'label', t('ch07.voltage.label'), 'ch07-voltage-label');
  label.htmlFor = 'ch07-voltage';
  const row = stepRow(doc, {
    less: {
      id: 'ch07-voltage-less',
      label: t('ch07.voltage.less'),
      onTap: () => pick(current - sweep.step),
    },
    more: {
      id: 'ch07-voltage-more',
      label: t('ch07.voltage.more'),
      onTap: () => pick(current + sweep.step),
    },
    range,
  });
  const readout = element(doc, 'p', 'ch07-voltage-value');
  const live = element(doc, 'p', 'ch07-voltage-live', 'visually-hidden');
  live.setAttribute('aria-live', 'polite');

  const box = element(doc, 'div', 'ch07-voltage-box');
  const prompt = textNode(doc, 'p', t('ch07.voltage.prompt'), 'ch07-voltage-prompt');
  box.append(prompt, label, row, readout, live);

  function readoutText(next) {
    const wavelength = formatTimes(lang, wavelengthAngstrom(next), 2);
    const angle = peakAngleDeg(chapter, next);
    if (angle === null) {
      return t('ch07.voltage.noBeam', {
        params: { voltage: next, wavelength, spacing: chapter.experiment.rowSpacingAngstrom },
      });
    }
    return t('ch07.voltage.value', {
      params: { voltage: next, wavelength, angle: formatTimes(lang, angle, 1) },
    });
  }

  function update(next, peak = null) {
    current = next;
    range.value = String(next);
    range.setAttribute('aria-valuetext', t('ch07.voltage.valueText', { params: { value: next } }));
    readout.textContent = readoutText(next);
    if (typeof peak === 'number') {
      live.textContent = t('ch07.phase.end', { params: { voltage: next, peak } });
    }
  }

  update(voltage);
  return { element: box, update };
}
