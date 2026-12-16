import { decodingGraph } from './decoding-graph.js';
import { FULL_GROWTH, peel } from './peeling.js';

function defectsOf(graph, detections) {
  const defects = new Uint8Array(graph.nodes);
  detections.forEach((layer, t) => defects.set(layer, t * layer.length));
  return defects;
}

function growClusters(graph, defects) {
  const { nodes, boundary, edges } = graph;
  const parent = Int32Array.from({ length: nodes }, (_, v) => v);
  const parity = Uint8Array.from(defects);
  const touches = new Uint8Array(nodes);
  touches[boundary] = 1;
  const growth = new Uint8Array(edges.length);

  const find = (v) => {
    let x = v;
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra === rb) return;
    parent[ra] = rb;
    parity[rb] ^= parity[ra];
    touches[rb] |= touches[ra];
  };
  const isActive = (v) => {
    const r = find(v);
    return parity[r] === 1 && touches[r] === 0;
  };
  const anyActive = () => Array.from({ length: nodes }, (_, v) => v).some(isActive);

  while (anyActive()) {
    edges.forEach((edge, e) => {
      if (growth[e] < FULL_GROWTH) {
        growth[e] = Math.min(FULL_GROWTH, growth[e] + Number(isActive(edge.a)) + Number(isActive(edge.b)));
      }
    });
    edges.forEach((edge, e) => {
      if (growth[e] === FULL_GROWTH) union(edge.a, edge.b);
    });
  }
  return growth;
}

export function unionFindDecoder(rounds) {
  const graphs = new WeakMap();
  const graphFor = (code) => {
    if (!graphs.has(code)) graphs.set(code, decodingGraph(code, rounds));
    return graphs.get(code);
  };
  return Object.freeze({
    name: 'union-find',
    decode(code, shot) {
      const graph = graphFor(code);
      const defects = defectsOf(graph, shot.detections);
      const grown = growClusters(graph, defects);
      return peel(graph, defects, grown, code.nData);
    },
  });
}
