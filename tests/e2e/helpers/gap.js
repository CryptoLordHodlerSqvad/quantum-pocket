import { readFileSync } from 'node:fs';
import { createTranslator } from '../../../src/i18n/t.js';
import { judge, measurePoints } from '../../../src/chapters/ch01.js';
import { verdictState } from '../../../src/ui/chapter-result.js';
import { roundTo } from '../../../src/ui/chapter-views.js';

function readJson(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
}

export function expectedGap(lang, hypothesisId, seed) {
  const chapter = readJson('../../../data/chapters/ch01.json');
  const ui = readJson(`../../../i18n/ui.${lang}.json`);
  const chosen = chapter.hypotheses.find((h) => h.id === hypothesisId);
  if (!chosen) throw new RangeError(`unknown hypothesis: ${hypothesisId}`);
  const { experiment } = chapter;
  const verdict = verdictState(judge(measurePoints(experiment, seed), chosen.formula, experiment));
  const t = createTranslator({ dictionaries: { [lang]: ui }, lang, fallback: lang });
  return t('chapter.gap', {
    params: {
      temperature: Math.round(verdict.temperature),
      measured: roundTo(verdict.measured, 2),
      name: chosen.person,
      predicted: roundTo(verdict.predicted, 2),
    },
  });
}
