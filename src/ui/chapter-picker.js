import { createDepthPicker } from './depth-picker.js';

export function createChapterPicker({ doc, t, chapter, depth, chooseDepth, settings, visible, onOpen }) {
  return createDepthPicker({
    doc,
    t,
    current: depth,
    onChoose: chooseDepth,
    settings,
    visible,
    sample: { key: `${chapter.id}.depthSample` },
    onOpen,
    onDismiss: () => history.back(),
  });
}
