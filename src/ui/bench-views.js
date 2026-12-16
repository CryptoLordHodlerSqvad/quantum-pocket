import { createBenchStage } from './bench-stage.js';
import { createSchematic } from './schematic.js';
import { createViewSwitch, initialView } from './bench-view-switch.js';

export function createBenchViews({ doc, t, chapter, stage3d, places, settings, onPick, depth = null }) {
  const stage = stage3d
    ? createBenchStage({
        doc,
        ...stage3d,
        engine: chapter.engine,
        places,
        onPick,
        viewLabels: { group: t('bench.view'), left: t('bench.turnLeft'), right: t('bench.turnRight'), out: t('bench.zoomOut'), in: t('bench.zoomIn'), reset: t('bench.resetView') },
      })
    : null;
  const schematic = chapter.schematic ? createSchematic({ doc, t, schematic: chapter.schematic, places, onSlot: onPick, depth }) : null;
  if (!stage && !schematic) return null;

  let view = initialView({ hasSchematic: Boolean(schematic), has3d: Boolean(stage), chosen: settings?.benchView?.() ?? null });
  const element = doc.createElement('div');
  element.className = 'bench-views';
  const switcher = stage && schematic ? createViewSwitch({ doc, t, current: view, onChoose: choose }) : null;
  let shown = null;

  function place() {
    const current = view === '3d' ? stage.element : schematic.element;
    element.replaceChildren(current, ...(switcher ? [switcher.element] : []));
  }

  function show(bench, lit, picked) {
    shown = [bench, lit, picked];
    if (view === '3d') stage.show(bench, lit);
    else schematic.draw({ bench, picked, lit });
  }

  function choose(next) {
    if (next === view) return;
    settings?.chooseBenchView?.(next);
    if (view === '3d') stage.hide();
    view = next;
    place();
    switcher.update(view);
    if (shown) show(...shown);
  }

  place();

  return Object.freeze({
    element,
    show,
    hide() {
      stage?.hide();
    },
    state() {
      return { view, scene: stage ? stage.state() : null, schematic: schematic && view === 'schematic' ? schematic.state() : null };
    },
  });
}
