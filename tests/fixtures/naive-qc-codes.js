/**
 * Naive classical models for the quantum error-correction and copying results
 * in golden.json quantum_computer. Each one must miss the quantum value.
 */

const QUBITS = 3;

/** A classical copy that claims fidelity 1 for every state cos(theta/2)|0> + sin(theta/2)|1>. */
export function classicalCopy(theta) {
  return 1;
}

/** Reads the three qubits in the 0/1 basis; the word is the logical value XOR the error. */
export function readingCode(alpha, errorQubit) {
  const beta = Math.sqrt(1 - alpha * alpha);
  const errorWord = [0, 1, 2].map((q) => (q === errorQubit ? 1 : 0)).join('');
  const flipped = (word) =>
    word
      .split('')
      .map((bit) => 1 - Number(bit))
      .join('');
  const syndromeProbabilities = Object.freeze({
    [errorWord]: alpha * alpha,
    [flipped(errorWord)]: beta * beta,
  });
  return {
    syndromeProbabilities,
    fidelity: alpha ** 4 + beta ** 4,
  };
}

/** Independent Z errors on the bit-flip code: the logical phase flips when the weight is odd. */
export function bitCodePhaseError(p) {
  let total = 0;
  for (let pattern = 0; pattern < 2 ** QUBITS; pattern += 1) {
    const flips = [0, 1, 2].map((k) => (pattern >> k) & 1);
    const weight = flips.reduce((sum, bit) => sum + bit, 0);
    if (weight % 2 === 1) total += p ** weight * (1 - p) ** (QUBITS - weight);
  }
  return total;
}

/** The belief that every added qubit adds protection: distance d = 2k - 1 gives p^k. */
export function moreQubitsAlwaysBetter(p, d) {
  return p ** ((d + 1) / 2);
}

/** A basis index drawn uniformly over the 2^n strings. */
export function uniformSampler(n, uniform) {
  return Math.floor(uniform() * 2 ** n);
}
