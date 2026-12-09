export function registerServiceWorker(nav, doc) {
  if (!('serviceWorker' in nav) || doc.querySelector('meta[name="build"]') === null) return null;
  return nav.serviceWorker
    .register('./sw.js', { scope: './' })
    .then((reg) => {
      const check = () => Promise.resolve(reg.update()).catch(() => {});
      check();
      doc.addEventListener('visibilitychange', () => {
        if (doc.visibilityState === 'visible') check();
      });
    })
    .catch(() => {});
}
