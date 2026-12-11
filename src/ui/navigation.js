const SHELL_STATE = { screen: 'shell' };

// Some embedded browsers throw SecurityError from the History API; the game must run without it.
function attempt(call) {
  try {
    call();
  } catch {
    return;
  }
}

export function createNavigator({ win, onState }) {
  return {
    start(state) {
      attempt(() => win.history.replaceState(state, ''));
      win.addEventListener('popstate', (event) => onState(event.state ?? SHELL_STATE));
    },
    push(state) {
      attempt(() => win.history.pushState(state, ''));
    },
    replace(state) {
      attempt(() => win.history.replaceState(state, ''));
    },
    back() {
      win.history.back();
    },
  };
}
