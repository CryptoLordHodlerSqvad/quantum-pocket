export function registerServiceWorker(nav, doc) {
  if (!('serviceWorker' in nav)) return null;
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
