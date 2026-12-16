export function decodingGraph(code, rounds) {
  const checks = code.checks.filter((check) => check.type === 'Z');
  const nZ = checks.length;
  const boundary = (rounds + 1) * nZ;
  const holders = Array.from({ length: code.nData }, () => []);
  checks.forEach((check, k) => {
    for (const q of check.data) holders[q].push(k);
  });
  const edges = [];
  for (let t = 0; t < rounds; t += 1) {
    for (let q = 0; q < code.nData; q += 1) {
      const [first, second] = holders[q];
      const b = second === undefined ? boundary : t * nZ + second;
      edges.push({ a: t * nZ + first, b, qubit: q });
    }
  }
  for (let t = 0; t < rounds; t += 1) {
    for (let k = 0; k < nZ; k += 1) {
      edges.push({ a: t * nZ + k, b: (t + 1) * nZ + k, qubit: -1 });
    }
  }
  const incident = Array.from({ length: boundary + 1 }, () => []);
  edges.forEach((edge, e) => {
    incident[edge.a].push(e);
    incident[edge.b].push(e);
  });
  return { nodes: boundary + 1, boundary, edges, incident };
}
