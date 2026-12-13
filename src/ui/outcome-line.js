import { element } from './view-parts.js';
import { formatNumber } from '../i18n/format.js';

function choiceText(t, chapter, outcome) {
  const choice = chapter.prediction.choices.find((c) => c.hypothesis === outcome.hypothesis);
  const key = outcome.agrees ? 'chapter.outcome.agrees' : 'chapter.outcome.differs';
  return t(key, { params: { choice: t(choice.key) } });
}

function numberText(t, chapter, outcome, lang) {
  const digits = chapter.prediction.axis.decimals ?? 2;
  const fixed = (value) =>
    formatNumber(lang, value, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const params = {
    ...outcome.params,
    predicted: fixed(outcome.predicted),
    measured: fixed(outcome.measured),
    error: fixed(outcome.error),
  };
  const sentence = outcome.within ? 'chapter.outcome.within' : 'chapter.outcome.outside';
  return `${t(`${chapter.id}.outcome`, { params })} ${t(sentence)}`;
}

export function outcomeText(t, chapter, outcome, lang) {
  if (outcome.kind === 'choice') return choiceText(t, chapter, outcome);
  if (outcome.kind === 'unknown') return t('chapter.outcome.unknown');
  return numberText(t, chapter, outcome, lang);
}

export function outcomeLine({ doc, t, chapter, outcome }) {
  if (outcome == null) return null;
  const line = element(doc, 'p', 'chapter-outcome');
  line.textContent = outcomeText(t, chapter, outcome, doc.documentElement.lang);
  return line;
}
