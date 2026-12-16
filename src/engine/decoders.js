// Decoders that read the final data readout only: majority vote, 1D matching and an exact d = 3 surface lookup.

const MATCHING_MAX_D = 29;
const LOOKUP_D = 3;

let lookupTable = null;

function assertRepetition(code) {
  if (code.name !== 'repetition') {
    throw new Error(`decoder needs the repetition code, got ${code.name}`);
  }
}

function assertLookupCode(code) {
  if (code.name !== 'surface' || code.d !== LOOKUP_D) {
    throw new Error(`lookup decoder needs surface distance ${LOOKUP_D}, got ${code.name} d=${code.d}`);
  }
}

function weightOf(bits) {
  return bits.reduce((acc, v) => acc + v, 0);
}

function complementOf(bits) {
  return Uint8Array.from(bits, (v) => v ^ 1);
}

function parityOf(bits, indices) {
  return indices.reduce((acc, i) => acc ^ bits[i], 0);
}

function zChecksOf(code) {
  return code.checks.filter((check) => check.type === 'Z');
}

function syndromeKey(checks, bits) {
  return checks.reduce((key, check, k) => key | (parityOf(bits, check.data) << k), 0);
}

function repetitionSyndrome(finalData) {
  return Uint8Array.from({ length: finalData.length - 1 }, (_, k) => finalData[k] ^ finalData[k + 1]);
}

function chainFromSyndrome(syndrome) {
  const chain = new Uint8Array(syndrome.length + 1);
  for (let k = 0; k < syndrome.length; k += 1) chain[k + 1] = chain[k] ^ syndrome[k];
  return chain;
}

function bitsOf(pattern, n) {
  return Uint8Array.from({ length: n }, (_, j) => (pattern >> j) & 1);
}

function buildLookupTable(code) {
  const checks = zChecksOf(code);
  const table = new Map();
  for (let pattern = 0; pattern < 2 ** code.nData; pattern += 1) {
    const bits = bitsOf(pattern, code.nData);
    const key = syndromeKey(checks, bits);
    const kept = table.get(key);
    if (kept === undefined || weightOf(bits) < weightOf(kept)) table.set(key, bits);
  }
  return table;
}

function tableFor(code) {
  lookupTable ??= buildLookupTable(code);
  return lookupTable;
}

export const majorityDecoder = Object.freeze({
  name: 'majority',
  decode(code, shot) {
    assertRepetition(code);
    const { finalData } = shot;
    return weightOf(finalData) < code.d / 2 ? finalData : complementOf(finalData);
  },
});

export const matchingDecoder = Object.freeze({
  name: 'matching-1d',
  decode(code, shot) {
    assertRepetition(code);
    if (code.d > MATCHING_MAX_D) {
      throw new RangeError(`matching-1d supports d <= ${MATCHING_MAX_D}, got ${code.d}`);
    }
    const chain = chainFromSyndrome(repetitionSyndrome(shot.finalData));
    const other = complementOf(chain);
    return weightOf(chain) <= weightOf(other) ? chain : other;
  },
});

export const lookupDecoder = Object.freeze({
  name: 'lookup',
  decode(code, shot) {
    assertLookupCode(code);
    return tableFor(code).get(syndromeKey(zChecksOf(code), shot.finalData));
  },
});
