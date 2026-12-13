export function element(doc, tag, id, className) {
  const node = doc.createElement(tag);
  if (id) node.id = id;
  if (className) node.className = className;
  return node;
}

export function button(doc, label, onTap) {
  const node = element(doc, 'button');
  node.type = 'button';
  node.textContent = label;
  node.addEventListener('click', onTap);
  return node;
}

export function text(t, item) {
  return t(item.key, { params: item.params ?? {} });
}
