/**
 * Complex numbers as `{ re, im }` pairs, and single-qubit gates as 2x2 matrices
 * in the basis |0>, |1>, row-major: `{ re: [a, b, c, d], im: [a, b, c, d] }`.
 */

export function complex(re, im = 0) {
  return { re, im };
}

export function add(a, b) {
  return complex(a.re + b.re, a.im + b.im);
}

export function mul(a, b) {
  return complex(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
}

export function conj(a) {
  return complex(a.re, -a.im);
}

export function abs2(a) {
  return a.re * a.re + a.im * a.im;
}

export function gate(re, im = [0, 0, 0, 0]) {
  return Object.freeze({ re: Object.freeze([...re]), im: Object.freeze([...im]) });
}

const SQRT_HALF = Math.SQRT1_2;

export const I = gate([1, 0, 0, 1]);
export const X = gate([0, 1, 1, 0]);
export const Y = gate([0, 0, 0, 0], [0, -1, 1, 0]);
export const Z = gate([1, 0, 0, -1]);
export const H = gate([SQRT_HALF, SQRT_HALF, SQRT_HALF, -SQRT_HALF]);

export function phase(phi) {
  return gate([1, 0, 0, Math.cos(phi)], [0, 0, 0, Math.sin(phi)]);
}

export function rotationY(theta) {
  const c = Math.cos(theta / 2);
  const s = Math.sin(theta / 2);
  return gate([c, -s, s, c]);
}
