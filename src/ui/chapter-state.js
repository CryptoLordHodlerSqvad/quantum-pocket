import { kindOf } from '../chapters/kinds.js';
import { characterState } from './character-view.js';
import { safeStorage } from '../state/storage.js';

export function screenState({ chapter, stage, hypothesis, prediction, tried, total, run, explore, bench, aid, notes, idle, steps }) {
  const { points, paused, measured, verdict, ...extra } = run.state();
  return {
    chapter: chapter.id,
    stage,
    hypothesis,
    prediction,
    tried: [...tried],
    points,
    total: total ?? kindOf(chapter).total(chapter),
    paused,
    measured,
    verdict,
    ...extra,
    explore: explore.state(),
    bench: bench.state(),
    aid: aid.state(),
    notebook: notes.state(),
    idle: idle.state(),
    characters: characterState(chapter, safeStorage()),
    ...(steps ? { steps: steps.state() } : {}),
  };
}
