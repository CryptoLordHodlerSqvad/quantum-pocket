import { kindOf } from '../chapters/kinds.js';

export function screenState({ chapter, stage, hypothesis, prediction, tried, total, run, explore, bench, aid, notes, idle }) {
  const { points, paused, measured, verdict } = run.state();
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
    explore: explore.state(),
    bench: bench.state(),
    aid: aid.state(),
    notebook: notes.state(),
    idle: idle.state(),
  };
}
