import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../core/config.js';
import { ironRadius, densityGcc, generateSystem } from '../core/system.js';
import { zones } from '../core/science.js';

// Exotic size rules (Generation-Rules.md, stage 6b). The Super-puff (stage 6c) and Iron (6d) and the Stripped core (6e) are generated.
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

// Super-puff generation (stage 6c). Seeds 1 to 4000 hold about 40 of them.
test('Super-puffs: in range, light enough, never with a sub-Neptune, second planet, inside the snow line', () => {
  const S = C.SUPERPUFF; let found = 0;
  for (let seed = 1; seed <= 4000; seed++) {
    const sys = generateSystem(seed, C), puffs = sys.planets.filter((p) => p.type === 'superpuff');
    assert.ok(puffs.length <= 1, `seed ${seed}: more than one`);
    if (!puffs.length) continue;
    found++;
    const p = puffs[0], i = sys.planets.indexOf(p);
    assert.ok(i >= 1, `seed ${seed}: innermost`);
    assert.ok(p.au < zones(sys.star).snow, `seed ${seed}: past the snow line`);
    assert.ok(!sys.planets.some((q) => q.type === 'subneptune'), `seed ${seed}: with a sub-Neptune`);
    assert.ok(p.radiusE >= S.radiusE[0] && p.radiusE <= S.radiusE[1] && p.massE >= S.massE[0] && p.massE <= S.massE[1], `seed ${seed}: size`);
    assert.ok(densityGcc(p.radiusE, p.massE) < S.maxDensityGcc, `seed ${seed}: density`);
  }
  assert.ok(found >= 15 && found <= 80, `found ${found}`);
});

test('Super-puff odds: about 6 in 100 systems roll an exotic world, 1 in 6 of those a Super-puff', () => {
  let n = 0; const N = 6000;
  for (let seed = 1; seed <= N; seed++) if (generateSystem(seed, C).planets.some((p) => p.type === 'superpuff')) n++;
  assert.ok(n / N > 0.003 && n / N < 0.012, `share ${n / N}`);   // 0.01 before the sub-Neptune systems are left out
});

// Iron generation (stage 6d). Seeds 1 to 3000 hold about 30 of them.
test('Iron worlds: innermost, inside the snow line, never with a sub-Neptune or Super-puff, size from the rule', () => {
  const I = C.IRON; let found = 0;
  for (let seed = 1; seed <= 3000; seed++) {
    const sys = generateSystem(seed, C), irons = sys.planets.filter((p) => p.type === 'iron');
    if (['WD', 'RG', 'NS', 'OB'].includes(sys.star.type)) continue;   // evolved stars have their own rules (evolved.test.js)
    assert.ok(irons.length <= 1, `seed ${seed}: more than one`);
    if (!irons.length) continue;
    found++;
    const p = irons[0];
    assert.ok(sys.planets.indexOf(p) === (sys.planets[0].type === 'gas' && sys.planets[0].au < 0.1 ? 1 : 0), `seed ${seed}: not innermost`);
    assert.ok(p.au < zones(sys.star).snow, `seed ${seed}: past the snow line`);
    assert.ok(!sys.planets.some((q) => q.type === 'subneptune' || q.type === 'superpuff'), `seed ${seed}: with another exotic or a sub-Neptune`);
    assert.ok(p.massE >= I.massE[0] && p.massE <= I.massE[1], `seed ${seed}: mass`);
    assert.ok(p.radiusE >= ironRadius(p.massE, 1, I) - 1e-9 && p.radiusE <= ironRadius(p.massE, I.cmf[0], I) + 1e-9, `seed ${seed}: radius`);
    const d = densityGcc(p.radiusE, p.massE);
    assert.ok(d > 6 && d < 25, `seed ${seed}: density ${d}`);
  }
  assert.ok(found >= 10 && found <= 60, `found ${found}`);
});

// Stripped core generation (stage 6e). Seeds 1 to 3000 hold about 30 of them.
test('Stripped cores: first planet, very close in, locked, no moons, 10 to 40 Earths at 5.5 g/cm3, never with another exotic', () => {
  const S = C.STRIPPED; let found = 0;
  for (let seed = 1; seed <= 3000; seed++) {
    const sys = generateSystem(seed, C), cores = sys.planets.filter((p) => p.type === 'strippedcore');
    if (['WD', 'RG', 'NS', 'OB'].includes(sys.star.type)) continue;   // evolved stars have their own rules (evolved.test.js)
    assert.ok(cores.length <= 1, `seed ${seed}: more than one`);
    if (!cores.length) continue;
    found++;
    const p = cores[0];
    assert.equal(sys.planets[0], p, `seed ${seed}: not first`);
    assert.ok(p.au <= S.au[1] * Math.cbrt(sys.star.mass) + 1e-9 && p.au < 0.1, `seed ${seed}: not close in (${p.au})`);
    assert.equal(p.moons.length, 0, `seed ${seed}: moons`);
    assert.ok(p.massE >= S.massE[0] - 1e-9 && p.massE <= S.massE[1] + 1e-9, `seed ${seed}: mass`);
    assert.ok(Math.abs(densityGcc(p.radiusE, p.massE) - S.densityGcc) < 1e-6, `seed ${seed}: density`);
    assert.ok(!sys.planets.some((q) => ['subneptune', 'superpuff', 'iron'].includes(q.type) || (q.type === 'gas' && q.au < 0.1)), `seed ${seed}: with another exotic`);
  }
  assert.ok(found >= 10 && found <= 60, `found ${found}`);
});

// Steam world generation (stage 6f). Seeds 1 to 3000 hold about 12 of them.
test('Steam worlds: first planet, hot (450 to 700 K), 2 to 9 Earths at 2.0 to 2.8 g/cm3, never with another exotic', () => {
  const S = C.STEAM; let found = 0;
  for (let seed = 1; seed <= 6000; seed++) {
    const sys = generateSystem(seed, C), worlds = sys.planets.filter((p) => p.type === 'steam');
    assert.ok(worlds.length <= 1, `seed ${seed}: more than one`);
    if (!worlds.length) continue;
    found++;
    const p = worlds[0];
    assert.equal(sys.planets[0], p, `seed ${seed}: not first`);
    const teq = S.teqConstK / Math.sqrt(p.au / Math.sqrt(sys.star.lum));   // the rule turned back into a temperature
    assert.ok(teq <= S.teqK[1] + 1e-6 && teq >= S.teqK[0] - 1e-6, `seed ${seed}: teq ${teq}`);
    assert.ok(p.au < zones(sys.star).snow, `seed ${seed}: past the snow line`);
    assert.ok(p.massE >= S.massE[0] - 1e-9 && p.massE <= S.massE[1] + 1e-9, `seed ${seed}: mass`);
    const d = densityGcc(p.radiusE, p.massE);
    assert.ok(d >= S.densityGcc[0] - 1e-6 && d <= S.densityGcc[1] + 1e-6, `seed ${seed}: density ${d}`);
    assert.ok(!sys.planets.some((q) => ['subneptune', 'superpuff', 'iron', 'strippedcore'].includes(q.type) || (q.type === 'gas' && q.au < 0.1)), `seed ${seed}: with another exotic`);
  }
  assert.ok(found >= 8 && found <= 50, `found ${found}`);
});

test('Steam world rule matches GJ 9827 d: 620 K round a 0.099 Sun-luminosity star is about 0.053 AU', () => {
  const au = (C.STEAM.teqConstK / 620) ** 2 * Math.sqrt(0.099);
  assert.ok(Math.abs(au - 0.053) < 0.002, `${au}`);
});

// Hycean generation (stage 6g). Only round M and K stars (Commander, 2026-12-15). Seeds 1 to 6000 hold about 20.
test('Hycean worlds: only round M and K, first planet, 250 to 430 K, 2 to 10 Earths inside the paper\'s radius lines, never with another exotic', () => {
  const H = C.HYCEAN; let found = 0;
  for (let seed = 1; seed <= 6000; seed++) {
    const sys = generateSystem(seed, C), worlds = sys.planets.filter((p) => p.type === 'hycean');
    assert.ok(worlds.length <= 1, `seed ${seed}: more than one`);
    if (!worlds.length) continue;
    found++;
    const p = worlds[0], l = Math.log10(p.massE);
    assert.ok(H.stars.includes(sys.star.type), `seed ${seed}: star ${sys.star.type}`);
    assert.equal(sys.planets[0], p, `seed ${seed}: not first`);
    const teq = H.teqConstK / Math.sqrt(p.au / Math.sqrt(sys.star.lum));
    assert.ok(teq <= H.teqK[1] + 1e-6 && teq >= H.teqK[0] - 1e-6, `seed ${seed}: teq ${teq}`);
    assert.ok(p.massE >= H.massE[0] - 1e-9 && p.massE <= H.massE[1] + 1e-9, `seed ${seed}: mass`);
    assert.ok(p.radiusE >= H.radiusLow[0] + H.radiusLow[1] * l - 1e-9 && p.radiusE <= H.radiusHigh[0] + H.radiusHigh[1] * l + 1e-9, `seed ${seed}: radius`);
    assert.ok(!sys.planets.some((q) => ['subneptune', 'superpuff', 'iron', 'strippedcore', 'steam'].includes(q.type) || (q.type === 'gas' && q.au < 0.1)), `seed ${seed}: with another exotic`);
  }
  assert.ok(found >= 8 && found <= 50, `found ${found}`);
});

test('Hycean rule matches the paper: K2-18 b at 250 K is 0.153 AU and TOI-270 d at 327 K is 0.072 AU (luminosity from radius and temperature)', () => {
  const lum = (r, t) => r ** 2 * (t / 5772) ** 4, au = (t, l) => (C.HYCEAN.teqConstK / t) ** 2 * Math.sqrt(l);
  assert.ok(Math.abs(au(250, lum(0.45, 3590)) - 0.153) < 0.003);
  assert.ok(Math.abs(au(327, lum(0.38, 3506)) - 0.072) < 0.003);
  // the paper's two planets sit inside the radius lines for their mass
  for (const [m, r] of [[8.63, 2.51], [4.78, 2.01]]) {
    const l = Math.log10(m);
    assert.ok(r >= C.HYCEAN.radiusLow[0] + C.HYCEAN.radiusLow[1] * l && r <= C.HYCEAN.radiusHigh[0] + C.HYCEAN.radiusHigh[1] * l, `m ${m}`);
  }
});
