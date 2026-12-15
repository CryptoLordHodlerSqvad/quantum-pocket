import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  maxKineticEnergy,
  stoppingPotential,
  thresholdFrequency,
} from '../../src/engine/photoelectric.js';

const WORK_FUNCTIONS_EV = [0.5, 1.0, 1.82, 2.28, 2.3, 4.5, 5.1];

describe('threshold rounding', () => {
  for (const w of WORK_FUNCTIONS_EV) {
    test(`zero kinetic energy and stopping potential at the threshold of W=${w} eV`, () => {
      const nu = thresholdFrequency(w);
      assert.equal(maxKineticEnergy(nu, w), 0);
      assert.equal(stoppingPotential(nu, w), 0);
    });
  }

  test('just below the threshold is null', () => {
    assert.equal(maxKineticEnergy(thresholdFrequency(2.28) * 0.999, 2.28), null);
  });

  test('just above the threshold is positive', () => {
    assert.ok(maxKineticEnergy(thresholdFrequency(2.28) * 1.001, 2.28) > 0);
  });
});
