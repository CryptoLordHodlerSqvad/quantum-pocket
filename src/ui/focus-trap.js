const FOCUSABLE = 'button:not([disabled]), [tabindex="0"]';

function focusables(container) {
  return [...container.querySelectorAll(FOCUSABLE)].filter((node) => node.tabIndex >= 0 && !node.closest('[hidden]'));
}

export function keepFocusIn(doc, container, isActive) {
  doc.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || !isActive()) return;
    const items = focusables(container);
    if (!items.length) return;
    const index = items.indexOf(doc.activeElement);
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && index <= 0) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (index === items.length - 1 || index === -1)) {
      event.preventDefault();
      first.focus();
    }
  });
}
