export const FULL_GROWTH = 2;

function spanningForest(graph, grown) {
  const { nodes, boundary, edges, incident } = graph;
  const order = [];
  const parentEdge = new Int32Array(nodes).fill(-1);
  const seen = new Uint8Array(nodes);
  const roots = [boundary, ...Array.from({ length: nodes }, (_, v) => v)];
  for (const root of roots) {
    if (seen[root]) continue;
    seen[root] = 1;
    const first = order.length;
    order.push(root);
    for (let head = first; head < order.length; head += 1) {
      const v = order[head];
      for (const e of incident[v]) {
        const u = edges[e].a === v ? edges[e].b : edges[e].a;
        if (grown[e] !== FULL_GROWTH || seen[u]) continue;
        seen[u] = 1;
        parentEdge[u] = e;
        order.push(u);
      }
    }
  }
  return { order, parentEdge };
}

export function peel(graph, defects, grown, nData) {
  const { edges } = graph;
  const { order, parentEdge } = spanningForest(graph, grown);
  const marks = Uint8Array.from(defects);
  const correction = new Uint8Array(nData);
  for (let i = order.length - 1; i >= 0; i -= 1) {
    const v = order[i];
    const e = parentEdge[v];
    if (e < 0 || marks[v] === 0) continue;
    const { a, b, qubit } = edges[e];
    const u = a === v ? b : a;
    marks[v] = 0;
    marks[u] ^= 1;
    if (qubit >= 0) correction[qubit] ^= 1;
  }
  return correction;
}
