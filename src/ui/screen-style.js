export const STAGE_STYLE = Object.freeze({ read: 'story', hypotheses: 'story', bench: 'lab', nature: 'plate', verdict: 'plate', explore: 'plate', history: 'story' });

export function setStyle(node, style) {
  if (typeof style === 'string' && style !== '') node.dataset.style = style;
  else delete node.dataset.style;
}

export function stageStyle(stage) {
  return Object.hasOwn(STAGE_STYLE, stage) ? STAGE_STYLE[stage] : null;
}
