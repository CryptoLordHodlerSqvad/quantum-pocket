export function trackButtonHeight(button, root, Observer) {
  const observer = new Observer(() => {
    const h = Math.ceil(button.getBoundingClientRect().height);
    if (h > 0) root.style.setProperty('--main-action-h', `${h}px`);
  });
  observer.observe(button);
  return observer;
}
