export function mainActionFor(stage, run, handlers) {
  if (stage === 'read') return { key: 'action.known', handler: handlers.toHypotheses };
  if (stage === 'nature') {
    return { key: run.paused ? 'action.resume' : 'action.pause', handler: handlers.togglePause };
  }
  if (stage === 'verdict' && run.verdict.holds) return { key: 'action.explore', handler: handlers.toExplore };
  if (stage === 'explore') return { key: 'action.history', handler: handlers.toHistory };
  if (stage === 'verdict') return { key: 'action.retry', handler: handlers.retry };
  return null;
}
