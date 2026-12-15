export function installGameHook({ win, revision, shell, screens, current, gl, useManualTime }) {
  const hook = Object.freeze({
    render_game_to_text() {
      const view = current() ? screens[current()].state() : shell.state();
      return JSON.stringify({
        screen: current() ?? 'shell',
        three: revision,
        ...view,
        render: gl ? gl.info() : null,
      });
    },
    advanceTime(ms) {
      useManualTime();
      screens[current()]?.advance?.(ms);
      return hook.render_game_to_text();
    },
  });

  Object.defineProperty(win, '__game', {
    value: hook,
    writable: false,
    configurable: false,
    enumerable: false,
  });
  return hook;
}
