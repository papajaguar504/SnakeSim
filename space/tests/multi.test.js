// Pairs and triples (Generation-Rules.md "Pairs and triples", built 2026-12-15).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../core/config.js';
import { generateSystem } from '../core/system.js';
import { createSim, newGame, step, emptyInput, cycleTarget } from '../core/sim.js';
import { STARS, zones, stableRadiusRound, stableRadiusOutside, combinedTeff, bodyDetails } from '../core/science.js';

const SYSTEMS = Array.from({ length: 6000 }, (_, i) => generateSystem(i + 1, C));
const multis = SYSTEMS.filter((s) => s.companions.length);
const share = (list, f) => list.filter(f).length / list.length;

test('the stable limits match Holman & Wiegert 1999 for equal masses', () => {
  assert.ok(Math.abs(stableRadiusRound(100, 0.5) - 27.4) < 1e-9);               // 0.464 - 0.190
  assert.ok(Math.abs(stableRadiusOutside(100, 0.5) - 238.75) < 1e-9);           // 1.60 + 2.06 - 1.2725
  assert.equal(stableRadiusRound(100, 0.01), stableRadiusRound(100, 0.1));      // held inside the fitted range
});

test('two equal stars give their own temperature; a hot and a cool star give something between', () => {
  const sun = { teff: 5770, radius: 1 };
  assert.ok(Math.abs(combinedTeff([sun, sun]) - 5770) < 60);
  const mix = combinedTeff([sun, { teff: 3430, radius: 0.36 }]);
  assert.ok(mix > 3430 && mix < 5770, `${mix}`);
});

test('about 25 in 100 systems are pairs and 2 in 100 triples; evolved stars and exotic worlds stay single', () => {
  const triples = share(SYSTEMS, (s) => s.companions.length === 2), pairs = share(SYSTEMS, (s) => s.companions.length === 1);
  assert.ok(Math.abs(pairs - 0.25) < 0.02, `pairs ${pairs}`);
  assert.ok(Math.abs(triples - 0.02) < 0.01, `triples ${triples}`);
  for (const s of multis) {
    assert.ok(!['WD', 'RG', 'NS', 'OB'].includes(s.star.type), `seed ${s.seed}`);
    assert.ok(!s.planets.some((p) => ['iron', 'strippedcore', 'superpuff', 'steam', 'hycean', 'diamond'].includes(p.type)), `seed ${s.seed}: exotic in a pair`);
  }
  const round = share(multis, (s) => s.planetsRound === 'both');
  assert.ok(Math.abs(round - 0.24) < 0.04, `round both ${round}`);
});

test('the main star is the heavier; separations lie in their bands; a third star is far out', () => {
  for (const s of multis) {
    const [c, third] = s.companions;
    assert.ok(STARS[c.starType].mass <= STARS[s.star.type].mass, `seed ${s.seed}: companion heavier`);
    const [lo, hi] = s.planetsRound === 'both' ? C.MULTI.pBandAu : C.MULTI.sBandAu;
    assert.ok(c.au >= lo && c.au <= hi, `seed ${s.seed}: separation ${c.au}`);
    if (third) assert.ok(third.au >= Math.max(C.MULTI.thirdMinAu, C.MULTI.thirdFactor * c.au) - 1e-9 && third.au <= C.MULTI.thirdMaxAu, `seed ${s.seed}: third at ${third.au}`);
    for (const x of s.companions) assert.ok(x.a < C.R, `seed ${s.seed}: star outside the space`);
  }
});

test('planets stay where orbits are stable: inside 0.8 of the limit round the main star, outside 1.2 of it round both', () => {
  for (const s of multis) {
    const m1 = STARS[s.star.type].mass, [c, third] = s.companions, m2 = c.massE * 3.003e-6, mu = m2 / (m1 + m2);
    let ceil = Infinity, floor = 0;
    if (s.planetsRound === 'both') floor = C.MULTI.pFloor * stableRadiusOutside(c.au, mu); else ceil = C.MULTI.sLimit * stableRadiusRound(c.au, mu);
    if (third) { const m3 = third.massE * 3.003e-6; ceil = Math.min(ceil, C.MULTI.sLimit * stableRadiusRound(third.au, m3 / (m1 + m2 + m3))); }
    for (const p of s.planets) assert.ok(p.au >= floor - 1e-9 && p.au <= ceil + 1e-9, `seed ${s.seed}: planet at ${p.au}, allowed ${floor} to ${ceil}`);
    assert.ok(s.planets.length >= 1, `seed ${s.seed}: no planet`);
  }
});

test('round both stars: the system carries the summed mass and brightness and zones from them', () => {
  const both = multis.filter((s) => s.planetsRound === 'both');
  assert.ok(both.length > 20);
  for (const s of both) {
    const a = STARS[s.star.type], b = STARS[s.companions[0].starType];
    assert.ok(Math.abs(s.star.mass - (a.mass + b.mass)) < 1e-9 && Math.abs(s.star.lum - (a.lum + b.lum)) < 1e-9, `seed ${s.seed}`);
    assert.deepEqual(zones(s.star), s.star.zones);
    assert.ok(s.star.zones.hzIn > zones(a).hzIn, `seed ${s.seed}: the zone did not move out`);
  }
});

test('companion stars are bodies: selectable, with details, and the sim runs', () => {
  const s = multis.find((x) => x.companions.length === 2 && x.planetsRound === 'main');
  const sim = createSim(s.seed);
  const stars = sim.world.bodies.filter((b) => b.kind === 'star' && b.def);
  assert.equal(stars.length, 2);
  newGame(sim);
  for (let i = 0; i < 120; i++) step(sim, emptyInput());
  const seen = new Set();
  for (let i = 0; i < sim.world.bodies.length + 1; i++) { cycleTarget(sim); seen.add(sim.target); }
  for (const b of stars) {
    assert.ok(seen.has(b.id), `${b.name} cannot be selected`);
    const rows = bodyDetails(b, sim.world, sim.cfg);
    assert.ok(rows.some(([l]) => l === 'Distance from the main star'));
  }
  assert.ok(bodyDetails(sim.world.bodies[0], sim.world, sim.cfg).some(([l, v]) => l === 'Other stars' && v === '2'));
});
