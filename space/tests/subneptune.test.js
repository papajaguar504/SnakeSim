import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../core/config.js';
import { subNeptuneMass, generateSystem } from '../core/system.js';
import { zones } from '../core/science.js';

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

// Generated (Generation-Rules.md): at most one, inside the snow line, innermost, sized by the rule, odds by star.
test('sub-Neptunes: one at most, inside the snow line, innermost, in size range, about the decided odds', () => {
  const [lo, hi] = C.SUBNEPTUNE.radiusE, count = {}, got = {};
  for (let seed = 1; seed <= 3000; seed++) {
    const sys = generateSystem(seed, C), subs = sys.planets.filter((p) => p.type === 'subneptune');
    const t = sys.star.type; count[t] = (count[t] || 0) + 1;
    assert.ok(subs.length <= 1, `seed ${seed}: ${subs.length}`);
    if (!subs.length) continue;
    got[t] = (got[t] || 0) + 1;
    const [p] = subs, snow = zones(sys.star).snow;
    assert.ok(p.au < snow, `seed ${seed}: outside the snow line`);
    assert.ok(p.radiusE >= lo && p.radiusE <= hi, `seed ${seed}: radius ${p.radiusE}`);
    assert.ok(Math.abs(p.massE - subNeptuneMass(p.radiusE, C.SUBNEPTUNE)) < 1e-9, `seed ${seed}: mass`);
    assert.ok(sys.planets.indexOf(p) <= 1, `seed ${seed}: not the innermost (a hot giant may be inside it)`);
    assert.ok(p.moons.every((m) => m.radiusE < 0.2), `seed ${seed}: a large moon`);
  }
  assert.ok(got.M / count.M > 0.33 && got.M / count.M < 0.47, `M ${got.M / count.M}`);
  assert.ok(got.G / count.G > 0.1 && got.G / count.G < 0.3, `G ${got.G / count.G}`);
});
