const ATTACK_SECONDS = 0.005;
const PEAK = 0.2;
const SOFT_PEAK = 0.08;

export function startSound(win, doc, enabled) {
  const sound = createSound({ AudioContextClass: win.AudioContext ?? win.webkitAudioContext });
  sound.setEnabled(enabled);
  for (const type of ['pointerup', 'click']) doc.addEventListener(type, () => sound.unlock());
  return sound;
}

export function createSound({ AudioContextClass }) {
  let context = null;
  let on = true;

  function ready() {
    return on && context !== null && context.state === 'running';
  }

  function note({ type, freq, start, dur, peak }) {
    const t = context.currentTime + start;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(context.destination);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + ATTACK_SECONDS);
    gain.gain.linearRampToValueAtTime(0, t + dur);
    osc.start(t);
    osc.stop(t + dur);
  }

  function play(notes) {
    if (!ready()) return;
    try {
      notes.forEach(note);
    } catch {
      return;
    }
  }

  return {
    unlock() {
      try {
        if (context === null) {
          if (AudioContextClass) context = new AudioContextClass();
          return;
        }
        if (context.state !== 'running') Promise.resolve(context.resume()).catch(() => {});
      } catch {
        return;
      }
    },
    setEnabled(value) {
      on = Boolean(value);
    },
    enabled() {
      return on;
    },
    tick(position) {
      play([{ type: 'sine', freq: 300 + position * 600, start: 0, dur: 0.03, peak: PEAK }]);
    },
    twoNote() {
      play([
        { type: 'sine', freq: 660, start: 0, dur: 0.12, peak: PEAK },
        { type: 'sine', freq: 880, start: 0.12, dur: 0.12, peak: PEAK },
      ]);
    },
    chime() {
      play([
        { type: 'triangle', freq: 523, start: 0, dur: 0.25, peak: PEAK },
        { type: 'sine', freq: 784, start: 0, dur: 0.25, peak: SOFT_PEAK },
      ]);
    },
    thud() {
      play([{ type: 'sine', freq: 110, start: 0, dur: 0.15, peak: PEAK }]);
    },
    stamp() {
      play([{ type: 'sine', freq: 140, start: 0, dur: 0.08, peak: SOFT_PEAK }]);
    },
  };
}
