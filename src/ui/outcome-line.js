import { element } from './view-parts.js';
import { formatNumber } from '../i18n/format.js';

function choiceKey(outcome) {
  if (outcome.earlier) {
    return outcome.agrees ? 'chapter.outcome.earlierAgrees' : 'chapter.outcome.earlierDiffers';
  }
  return outcome.agrees ? 'chapter.outcome.agrees' : 'chapter.outcome.differs';
}

function choiceText(t, chapter, outcome) {
  const choice = chapter.prediction.choices.find((c) => c.hypothesis === outcome.hypothesis);
  if (!choice) return null;
  const key = choiceKey(outcome);
  return t(key, { params: { choice: t(choice.key) } });
}

function numberText(t, chapter, outcome, lang) {
  const digits = chapter.prediction.axis.decimals ?? 2;
  const fixed = (value) =>
    formatNumber(lang, value, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const figures = { predicted: fixed(outcome.predicted), measured: fixed(outcome.measured) };
  const prefix = outcome.earlier ? `${t('chapter.outcome.earlier')} ` : '';
  if (outcome.error === null) {
    return prefix + t(`${chapter.id}.outcome`, { params: { ...outcome.params, ...figures } });
  }
  const params = { ...outcome.params, ...figures, error: fixed(outcome.error) };
  const sentence = outcome.within ? 'chapter.outcome.within' : 'chapter.outcome.outside';
  return `${prefix}${t(`${chapter.id}.outcome`, { params })} ${t(sentence)}`;
}

export function outcomeText(t, chapter, outcome, lang) {
  if (outcome.kind === 'choice') return choiceText(t, chapter, outcome);
  if (outcome.kind === 'unknown') return t('chapter.outcome.unknown');
  return numberText(t, chapter, outcome, lang);
}

export function outcomeLine({ doc, t, chapter, outcome }) {
  if (outcome == null) return null;
  const text = outcomeText(t, chapter, outcome, doc.documentElement.lang);
  if (text === null) return null;
  const line = element(doc, 'p', 'chapter-outcome');
  line.textContent = text;
  return line;
}
