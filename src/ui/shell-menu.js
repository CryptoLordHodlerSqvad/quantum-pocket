export function createShellMenu(doc, entries) {
  const nav = doc.createElement('nav');
  nav.id = 'shell-menu';
  nav.append(...entries.map(menuButton));
  doc.getElementById('app').append(nav);
  return nav;

  function menuButton({ id, label, onClick }) {
    const entry = doc.createElement('button');
    entry.id = id;
    entry.type = 'button';
    entry.textContent = label;
    entry.addEventListener('click', onClick);
    return entry;
  }
}
