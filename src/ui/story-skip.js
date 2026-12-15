import { button } from './view-parts.js';

const SKIP_DEPTH = 'researcher';

export function skipsStory(depth) {
  return depth === SKIP_DEPTH;
}

function storyButton(doc, label, id, onTap) {
  const node = button(doc, label, onTap);
  node.id = id;
  node.className = 'story-skip';
  return node;
}

export function storySkip(doc, t, onSkip) {
  return storyButton(doc, t('action.skipStory'), 'story-skip', onSkip);
}

export function storyLink(doc, t, onStory) {
  return storyButton(doc, t('action.toStory'), 'story-back', onStory);
}
