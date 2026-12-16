export const MAX_VISIBLE = 5;
export const BUNDLE_SIZE = 4;

function range(from, to) {
  return Array.from({ length: to - from }, (_, i) => from + i);
}

function single(col) {
  return Object.freeze({ cols: Object.freeze([col]) });
}

function bundle(cols) {
  return Object.freeze({ cols: Object.freeze(cols) });
}

function bundlesOf(cols) {
  const groups = [];
  for (let i = 0; i < cols.length; i += BUNDLE_SIZE) {
    const rest = cols.slice(i, i + BUNDLE_SIZE);
    groups.push(bundle(rest));
  }
  return groups;
}

export function columnGroups(qubits) {
  if (qubits <= MAX_VISIBLE) return Object.freeze(range(0, qubits).map(single));
  const bundles = Math.ceil((qubits - MAX_VISIBLE) / 3);
  const singles = MAX_VISIBLE - bundles;
  const head = range(0, singles).map(single);
  const tail = bundlesOf(range(singles, qubits));
  return Object.freeze([...head, ...tail]);
}

export function openBundle(groups, current, index) {
  if (!Number.isInteger(index) || index < 0 || index >= groups.length) return null;
  if (groups[index].cols.length < 2) return null;
  return index === current ? null : index;
}
