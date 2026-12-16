export function actionBand(doc, action) {
  const band = doc.createElement('div');
  band.className = 'chapter-band';
  band.append(action);
  return band;
}

export function mainActionFor(stage, run, handlers, benchReady = false, highlighted = null, steps = false) {
  if (stage === 'read' && highlighted !== null) return { key: 'action.playAs', depth: highlighted, handler: handlers.toHypotheses };
  if (stage === 'read') return { key: 'action.known', handler: handlers.toHypotheses };
  if (stage === 'bench' && steps) return { key: benchReady ? 'action.ready' : 'bench.notReady', handler: handlers.toSteps, disabled: !benchReady };
  if (stage === 'bench') {
    return { key: benchReady ? 'action.ready' : 'bench.notReady', handler: handlers.toPredict, disabled: !benchReady };
  }
  if (stage === 'nature') {
    return { key: run.paused ? 'action.resume' : 'action.pause', handler: handlers.togglePause };
  }
  if (stage === 'verdict' && steps) return { key: 'action.next', handler: handlers.toHypotheses };
  if (stage === 'verdict' && run.verdict.holds) return { key: 'action.explore', handler: handlers.toExplore };
  if (stage === 'explore') return { key: 'action.history', handler: handlers.toHistory };
  if (stage === 'verdict') return { key: 'action.retry', handler: handlers.retry };
  if (stage === 'history' && typeof handlers.toJourney === 'function') return { key: 'action.journey', handler: handlers.toJourney };
  if (stage === 'history' && typeof handlers.toForward === 'function') {
    return { key: 'action.forward', handler: handlers.toForward };
  }
  if (stage === 'history' && typeof handlers.toTimeline === 'function') {
    return { key: 'action.timeline', handler: handlers.toTimeline };
  }
  if (stage === 'history') return { key: 'action.replay', handler: handlers.replay };
  return null;
}
