import { createBenchStage } from './bench-stage.js';

export function createBenchViews({ doc, t, chapter, stage3d, places, onPick }) {
  return stage3d
    ? createBenchStage({
        doc,
        ...stage3d,
        engine: chapter.engine,
        places,
        onPick,
        viewLabels: { group: t('bench.view'), left: t('bench.turnLeft'), right: t('bench.turnRight'), out: t('bench.zoomOut'), in: t('bench.zoomIn'), reset: t('bench.resetView') },
      })
    : null;
}
