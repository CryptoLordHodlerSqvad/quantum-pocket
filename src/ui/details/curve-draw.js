const THRESHOLD = 0.6;

export function drawCurves(svg) {
  const group = svg.querySelector('.chart-curves');
  if (!group) return;
  group.classList.remove('chart-wait');
  group.classList.add('chart-draw');
  group.addEventListener('animationend', () => group.classList.remove('chart-draw'), {
    once: true,
  });
}

export function createThumbDraw({ win }) {
  const drawn = new Set();

  function observe(svg, key) {
    if (drawn.has(key) || !win?.IntersectionObserver) return;
    svg.querySelector('.chart-curves')?.classList.add('chart-wait');
    const observer = new win.IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        drawn.add(key);
        drawCurves(svg);
        observer.disconnect();
      },
      { threshold: THRESHOLD },
    );
    observer.observe(svg);
  }

  return { observe };
}
