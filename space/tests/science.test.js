// The science behind the Details window, checked against the Solar System.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STARS, zones, periodYears, equilibriumTemp, bodyDetails, fmtDistance } from '../core/science.js';
import { createSim } from '../core/sim.js';

test('a Sun-like star gives Earth a one year orbit, about 255 K, inside the habitable zone', () => {
  assert.ok(Math.abs(periodYears(1, 1) - 1) < 1e-9);
  assert.ok(Math.abs(periodYears(5.2, 1) - 11.86) < 0.05, 'Jupiter');
  assert.ok(Math.abs(equilibriumTemp(1, 1) - 255) < 2);
  const z = zones(STARS.G);
  assert.ok(z.hzIn < 1 && z.hzOut > 1 && z.snow > 2.5);
});

test('every body in a system has details', () => {
  const sim = createSim(1234);
  for (const b of sim.world.bodies) {
    const rows = bodyDetails(b, sim.world, sim.cfg);
    assert.equal(rows[0][0], 'Type');
    for (const [, value] of rows) assert.ok(!/NaN|undefined/.test(value), value);
  }
});

test('distances read in AU when large and in km when small', () => {
  assert.equal(fmtDistance(2500000, 2500000), '1.00 AU');
  assert.equal(fmtDistance(6420, 2500000), '384,173 km');
});
