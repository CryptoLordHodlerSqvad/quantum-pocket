import { kindOf } from '../chapters/kinds.js';

function lightFields(runState) {
  return 'light' in runState ? { light: runState.light, electrons: runState.electrons } : {};
}

export function screenState({ chapter, stage, hypothesis, prediction, tried, total, run, explore, bench, aid, notes, idle }) {
  const runState = run.state();
  const { points, paused, measured, verdict } = runState;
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
    ...lightFields(runState),
    explore: explore.state(),
    bench: bench.state(),
    aid: aid.state(),
    notebook: notes.state(),
    idle: idle.state(),
  };
}
