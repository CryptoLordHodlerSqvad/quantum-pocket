export const SLOW_COUNT = 10;
export const SLOW_MS = 500;
export const STEADY_RATE = 10;
export const STEADY_MS = 2000;
export const GROWTH = 4;
export const FIRST_HOLD_MS = 2000;
export const HOLD_MS = 600;
export const VERDICT_MS = 700;
export const SLICE_MS = 16;

const slowEnd = SLOW_COUNT * SLOW_MS;
const steadyEnd = slowEnd + STEADY_MS;
const base = SLOW_COUNT + (STEADY_RATE * STEADY_MS) / 1000;

export function firedAt(ms, total) {
  let fired;
  if (ms < slowEnd) {
    fired = Math.floor(ms / SLOW_MS) + 1;
  } else if (ms < steadyEnd) {
    fired = SLOW_COUNT + Math.floor(((ms - slowEnd) * STEADY_RATE) / 1000);
  } else {
    const tau = (ms - steadyEnd) / 1000;
    fired = base + Math.floor((STEADY_RATE * (GROWTH ** tau - 1)) / Math.log(GROWTH));
  }
  return Math.min(total, fired);
}

export function startPace() {
  return { clock: 0, fired: 0, hold: 0, next: 0, back: 0, end: 0, done: false };
}

function takeHits(state, { hits, isBack, drawnFrom }, events) {
  let cur = state;
  while (cur.next < hits.length && hits[cur.next].index < cur.fired) {
    const hit = hits[cur.next];
    cur = { ...cur, next: cur.next + 1 };
    if (!isBack(hit)) {
      if (hit.angle > drawnFrom) events.push({ type: 'wide', hit });
      continue;
    }
    const back = cur.back + 1;
    events.push({ type: 'back', hit, first: back === 1 });
    return { ...cur, back, fired: hit.index + 1, hold: back === 1 ? FIRST_HOLD_MS : HOLD_MS };
  }
  return cur;
}

function stepFired(state, dt, env, events) {
  const clock = state.clock + dt;
  const next = takeHits({ ...state, clock, fired: firedAt(clock, env.total) }, env, events);
  if (next.fired >= env.total && state.fired < env.total) events.push({ type: 'end' });
  return next;
}

function stepEnded(state, dt, events) {
  const end = state.end + dt;
  if (end < VERDICT_MS) return { ...state, end };
  events.push({ type: 'verdict' });
  return { ...state, end, done: true };
}

function stepSlice(state, dt, env, events) {
  if (state.hold > 0) return { ...state, hold: Math.max(0, state.hold - dt) };
  if (state.fired >= env.total) return stepEnded(state, dt, events);
  return stepFired(state, dt, env, events);
}

function firedAlreadyNamed(events, fired) {
  return events.some((event) => event.hit && event.hit.index === fired - 1);
}

export function stepPace(state, ms, env) {
  const events = [];
  let next = { ...state };
  let left = ms;
  while (left > 0 && !next.done) {
    const dt = Math.min(SLICE_MS, left);
    left -= dt;
    next = stepSlice(next, dt, env, events);
  }
  if (next.fired > state.fired && !firedAlreadyNamed(events, next.fired)) {
    events.push({ type: 'alpha', index: next.fired - 1 });
  }
  return { state: next, events };
}
