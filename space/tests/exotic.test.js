import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../core/config.js';
import { ironRadius, densityGcc } from '../core/system.js';

// Exotic size rules (Generation-Rules.md, stage 6b). Not generated yet.
test('Super-puff ranges give a density under the 0.3 g/cm3 definition at every corner', () => {
  const S = C.SUPERPUFF;
  for (const r of S.radiusE) for (const m of S.massE) assert.ok(densityGcc(r, m) < S.maxDensityGcc, `r ${r} m ${m}`);
  const lo = densityGcc(S.radiusE[1], S.massE[0]), hi = densityGcc(S.radiusE[0], S.massE[1]);
  assert.ok(lo > 0.01 && hi < 0.3, `${lo} to ${hi}`);
});

test('Iron radius: the paper fit holds up to CMF 0.4 (Earth-like gives 1.00)', () => {
  const I = C.IRON;
  assert.ok(Math.abs(ironRadius(1, 0.325, I) - 1.00175) < 1e-4, 'Earth-like at 1 Earth mass');
  assert.ok(Math.abs(ironRadius(8, 0.4, I) - (1.07 - 0.084) * 8 ** (1 / 3.7)) < 1e-9);
});

test('Iron radius meets the pure-iron column of the paper at CMF 1', () => {
  for (const [m, r] of C.IRON.pureIronRadiusE) assert.ok(Math.abs(ironRadius(m, 1, C.IRON) - r) < 1e-9, `mass ${m}`);
});

test('Iron worlds: smaller with more iron, never larger than the CMF 0.4 fit, never smaller than pure iron', () => {
  const I = C.IRON, [m0, m1] = I.massE, [c0, c1] = I.cmf;
  for (let m = m0; m <= m1 + 1e-9; m += 0.25) {
    const a = ironRadius(m, c0, I), b = ironRadius(m, c1, I), pure = ironRadius(m, 1, I);
    assert.ok(a > b && b > pure, `mass ${m}: ${a} ${b} ${pure}`);
    assert.ok(a < ironRadius(m, I.cmfFitMax, I), `mass ${m}`);
    const d = densityGcc(b, m);
    assert.ok(d > 6 && d < 25, `mass ${m}: density ${d}`);
  }
});
