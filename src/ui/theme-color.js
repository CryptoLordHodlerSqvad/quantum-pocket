const DARK_QUERY = '(prefers-color-scheme: dark)';
const WATCHED = Object.freeze({ attributes: true, subtree: true, attributeFilter: ['data-style', 'hidden'] });

export function themeColorOf(doc, win) {
  const top = doc.elementFromPoint(win.innerWidth / 2, 1);
  const owner = top?.closest('[data-style]') ?? doc.documentElement;
  return win.getComputedStyle(owner).getPropertyValue('--bg').trim();
}

export function watchThemeColor(doc, win) {
  const meta = doc.querySelector('meta[name="theme-color"]');
  let last = null;
  const write = () => {
    const value = themeColorOf(doc, win);
    if (value === last) return;
    last = value;
    meta.setAttribute('content', value);
  };
  write();
  new win.MutationObserver(write).observe(doc.documentElement, WATCHED);
  win.matchMedia(DARK_QUERY).addEventListener('change', write);
}
