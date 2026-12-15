import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../core/config.js';
import { subNeptuneMass } from '../core/system.js';

// Sub-Neptune size rule (Generation-Rules.md): radius 2.0 to 3.5 Earths, mass from Chen & Kipping 2017.
test('sub-Neptune mass follows the fitted line at the limits and the usual size', () => {
  const S = C.SUBNEPTUNE, near = (a, b) => Math.abs(a - b) < 0.05;
  assert.ok(near(subNeptuneMass(S.radiusE[0], S), 4.6), 'at 2.0 radii about 4.6 Earths');
  assert.ok(near(subNeptuneMass(S.usualRadiusE, S), 6.3), 'at 2.4 radii about 6.3 Earths');
  assert.ok(near(subNeptuneMass(S.radiusE[1], S), 12.0), 'at 3.5 radii about 12 Earths');
});

test('sub-Neptune sizes keep the radius gap clear and meet the ice giants', () => {
  const [lo, hi] = C.SUBNEPTUNE.radiusE;
  assert.ok(lo >= 2.0, 'nothing in the 1.5 to 2.0 gap');
  assert.ok(C.SUBNEPTUNE.usualRadiusE > lo && C.SUBNEPTUNE.usualRadiusE < hi);
  assert.equal(hi, 3.5, 'ice giants start at 3.5');
});
