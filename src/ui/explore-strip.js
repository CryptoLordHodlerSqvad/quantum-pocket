export function stripLine(challenges, done, fresh) {
  if (fresh.length > 0) {
    const last = fresh.at(-1);
    return {
      key: 'explore.challengeDone',
      challenge: challenges.find((c) => c.id === last),
      done: true,
    };
  }
  const open = challenges.findIndex((c) => !done.has(c.id));
  if (open === -1) return { key: 'explore.challengesAll', challenge: null, done: true };
  return {
    key: 'explore.challengeOf',
    challenge: challenges[open],
    n: open + 1,
    total: challenges.length,
    done: false,
  };
}

export function createExploreStrip({ doc, t, challenges }) {
  const element = doc.createElement('p');
  element.id = 'explore-strip';
  element.setAttribute('role', 'status');
  let line = null;

  function update(done, fresh) {
    line = stripLine(challenges, done, fresh);
    element.textContent = t(line.key, {
      params: {
        n: line.n,
        total: line.total,
        text: line.challenge ? t(line.challenge.key, { params: line.challenge.params ?? {} }) : '',
      },
    });
    element.classList.toggle('done', line.done);
    element.dataset.key = line.key;
  }

  return {
    element,
    update,
    state() {
      return { key: line?.key ?? null, challenge: line?.challenge?.id ?? null };
    },
  };
}
