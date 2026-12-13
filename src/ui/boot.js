const LEAVE_MS = 160;

// WebKit paints nothing while url() font faces are pending at parse time (#372).
export function declareFonts(doc) {
  const template = doc.getElementById('font-faces');
  if (!template) return;
  doc.head.append(template.content.cloneNode(true));
  template.remove();
}

export function dismissBoot(doc, setTimer = setTimeout) {
  declareFonts(doc);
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
