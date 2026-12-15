import { button } from './view-parts.js';

export const SKIP_DEPTH = 'researcher';

export function skipsStory(depth) {
  return depth === SKIP_DEPTH;
}

export function storySkip(doc, t, onSkip) {
  const node = button(doc, t('action.skipStory'), onSkip);
  node.id = 'story-skip';
  node.className = 'story-skip';
  return node;
}
