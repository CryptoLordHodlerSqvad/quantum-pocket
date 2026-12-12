const LEAVE_MS = 160;

export function dismissBoot(doc, setTimer = setTimeout) {
  const boot = doc.getElementById('boot');
  if (!boot) return;
  if (doc.documentElement.dataset.motion === 'reduce') {
    boot.remove();
    return;
  }
  if (boot.classList.contains('leaving')) return;
  boot.classList.add('leaving');
  setTimer(() => boot.remove(), LEAVE_MS);
}
