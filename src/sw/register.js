export function registerServiceWorker(nav, doc) {
  if (!('serviceWorker' in nav)) return null;
  return nav.serviceWorker
    .register('./sw.js', { scope: './' })
    .then((reg) => {
      reg.update();
      doc.addEventListener('visibilitychange', () => {
        if (doc.visibilityState === 'visible') reg.update();
      });
    })
    .catch(() => {});
}
