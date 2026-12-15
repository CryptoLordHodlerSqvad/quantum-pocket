const SEED_SALT = 0x9e3779b9;
const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;
const TWO_POW_32 = 4294967296;
const TWO_POW_26 = 67108864;
const TWO_POW_53 = 9007199254740992;
const MAX_SEED = 4294967295;

export const PURPOSES = Object.freeze(['physics', 'effects']);

function hash32(value) {
  let x = value >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return x >>> 0;
}

function purposeId(name) {
  let hash = FNV_OFFSET;
  for (let k = 0; k < name.length; k += 1) {
    hash ^= name.charCodeAt(k);
    hash = Math.imul(hash, FNV_PRIME);
  }
  return hash >>> 0;
}

export function bits(seed, purpose, i, j) {
  let h = hash32((seed >>> 0) ^ SEED_SALT);
  h = hash32(h ^ purposeId(purpose));
  h = hash32(h ^ (i >>> 0));
  h = hash32(h ^ Math.floor(i / TWO_POW_32));
  return hash32(h ^ j);
}

export function uniform(seed, purpose, i, j = 0) {
  const high = bits(seed, purpose, i, 2 * j) >>> 5;
  const low = bits(seed, purpose, i, 2 * j + 1) >>> 6;
  return (high * TWO_POW_26 + low) / TWO_POW_53;
}

function validate(seed, purpose, i) {
  if (!Number.isInteger(seed) || seed < 0 || seed > MAX_SEED) {
    throw new TypeError(`seed must be an integer in 0..${MAX_SEED}, got ${seed}`);
  }
  if (!PURPOSES.includes(purpose)) {
    throw new TypeError(`purpose must be one of ${PURPOSES.join(', ')}, got ${purpose}`);
  }
  if (i !== undefined && (!Number.isSafeInteger(i) || i < 0)) {
    throw new TypeError(`i must be a non-negative safe integer, got ${i}`);
  }
}

export function createStream(seed, purpose) {
  validate(seed, purpose);
  return Object.freeze({
    purpose,
    at(i) {
      validate(seed, purpose, i);
      return uniform(seed, purpose, i, 0);
    },
    event(i) {
      validate(seed, purpose, i);
      let k = 0;
      return Object.freeze({
        next() {
          const value = uniform(seed, purpose, i, k);
          k += 1;
          return value;
        },
      });
    },
  });
}
