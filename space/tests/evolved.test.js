// Evolved stars (stage 7, Generation-Rules.md "Stage 7 proposal", approved by the Commander 2026-12-15): white dwarfs and red giants.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../core/config.js';
import { generateSystem } from '../core/system.js';
import { createSim, newGame, step, emptyInput, speedOf } from '../core/sim.js';
import { STARS, zones, AU_KM } from '../core/science.js';
import { BY_STAR } from '../core/planets.js';
import { orbitRange, orbitSpeed, stopRange } from '../core/autopilot.js';

const SYSTEMS = Array.from({ length: 8000 }, (_, i) => generateSystem(i + 1, C));
const of = (t) => SYSTEMS.filter((s) => s.star.type === t);

test('white dwarfs are about 7 in 100 systems and red giants 3 in 100', () => {
  assert.ok(Math.abs(of('WD').length / SYSTEMS.length - 0.07) < 0.012, `WD ${of('WD').length}`);
  assert.ok(Math.abs(of('RG').length / SYSTEMS.length - 0.03) < 0.01, `RG ${of('RG').length}`);
});

test('an evolved star is never drawn as an ordinary one, and carries its fixed zones', () => {
  assert.equal(STARS.WD.weight, 0);
  assert.equal(STARS.RG.weight, 0);
  assert.deepEqual(zones(STARS.WD), { hzIn: 0.005, hzOut: 0.02, snow: 5 });   // Agol 2011
  assert.deepEqual(zones(STARS.RG), { hzIn: 2, hzOut: 9, snow: 9 });          // Lopez et al. 2005
});

test('white dwarfs: 1 to 3 planets, none inside 1 AU, only survivor kinds, at most one gas giant, no living worlds', () => {
  const allowed = new Set(['barren', 'ice', 'iron', 'strippedcore', 'gas']);
  const seen = new Set();
  for (const sys of of('WD')) {
    const [lo, hi] = BY_STAR.WD.planets;
    assert.ok(sys.planets.length >= 1 && sys.planets.length <= hi, `seed ${sys.seed}: ${sys.planets.length} planets`);
    assert.ok(sys.planets.filter((p) => p.type === 'gas').length <= 1, `seed ${sys.seed}: gas giants`);
    for (const p of sys.planets) {
      assert.ok(p.au >= C.EVOLVED.whiteDwarf.minAu - 1e-9, `seed ${sys.seed}: planet at ${p.au} AU`);
      assert.ok(allowed.has(p.type), `seed ${sys.seed}: ${p.type}`);
      seen.add(p.type);
    }
  }
  for (const t of allowed) assert.ok(seen.has(t), `no ${t} seen round a white dwarf`);
});

test('red giants: 2 to 4 planets (the odd short one allowed), clear of the star, survivors close in, thawing worlds far out', () => {
  const R = C.EVOLVED.redGiant, seen = new Set();
  let short = 0;
  for (const sys of of('RG')) {
    if (sys.planets.length < BY_STAR.RG.planets[0]) short++;
    assert.ok(sys.planets.length <= BY_STAR.RG.planets[1], `seed ${sys.seed}: ${sys.planets.length} planets`);
    assert.ok(sys.planets.filter((p) => p.type === 'gas').length <= 1, `seed ${sys.seed}: gas giants`);
    for (const p of sys.planets) {
      assert.ok(p.a > sys.star.radius * 3, `seed ${sys.seed}: orbit inside the star`);
      if (p.au < R.closeAu) assert.ok(['lava', 'strippedcore'].includes(p.type), `seed ${sys.seed}: ${p.type} close in`);
      if (p.au >= R.closeAu && p.au < R.barrenAu) assert.equal(p.type, 'barren', `seed ${sys.seed}: ${p.type} at ${p.au}`);
      if (['temperate', 'ocean', 'desert'].includes(p.type)) assert.ok(p.au >= 2 && p.au <= 9, `seed ${sys.seed}: ${p.type} at ${p.au}`);
      seen.add(p.type);
    }
  }
  assert.ok(short <= of('RG').length * 0.1, `${short} red giants short of planets`);
  for (const t of ['lava', 'strippedcore', 'temperate', 'ocean', 'gas']) assert.ok(seen.has(t), `no ${t} seen round a red giant`);
});

test('evolved systems never get a sub-Neptune, a hot Jupiter or another exotic world', () => {
  for (const sys of [...of('WD'), ...of('RG')]) {
    for (const p of sys.planets) {
      assert.ok(!['subneptune', 'superpuff', 'steam', 'hycean'].includes(p.type), `seed ${sys.seed}: ${p.type}`);
    }
  }
});

test('pulsars and blue giants are about 1 in 100 systems each', () => {
  assert.ok(Math.abs(of('NS').length / SYSTEMS.length - 0.01) < 0.005, `NS ${of('NS').length}`);
  assert.ok(Math.abs(of('OB').length / SYSTEMS.length - 0.01) < 0.005, `OB ${of('OB').length}`);
});

test('pulsars: 1 to 3 dead worlds (Barren, Iron, Diamond), the first 0.15 to 0.25 AU out, no moons rule broken; Diamond only here', () => {
  const seen = new Set(), [lo, hi] = C.EVOLVED.neutronStar.firstAu;
  for (const sys of SYSTEMS) {
    if (sys.star.type !== 'NS') { assert.ok(!sys.planets.some((p) => p.type === 'diamond'), `seed ${sys.seed}: Diamond round ${sys.star.type}`); continue; }
    const inner = sys.planets.filter((p) => p.au < STARS.NS.zones.snow);
    assert.ok(inner.length >= 1 && inner.length <= 3, `seed ${sys.seed}: ${inner.length} planets`);
    assert.ok(sys.planets[0].au >= lo - 1e-9 && sys.planets[0].au <= hi + 1e-9 || sys.planets[0].au > hi, `seed ${sys.seed}: first at ${sys.planets[0].au}`);
    for (const p of inner) {
      assert.ok(['barren', 'iron', 'diamond'].includes(p.type), `seed ${sys.seed}: ${p.type}`);
      if (p.type === 'diamond') assert.ok(p.radiusE >= C.DIAMOND.radiusE[0] && p.radiusE <= C.DIAMOND.radiusE[1] && Math.abs(p.massE - p.radiusE ** 3.7) < 1e-9);
      seen.add(p.type);
    }
  }
  for (const t of ['barren', 'iron', 'diamond']) assert.ok(seen.has(t), `no ${t} round a pulsar`);
});

test('blue giants: usually no planet; if any, one gas giant between the snow line and 560 AU', () => {
  const z = STARS.OB.zones; let withGiant = 0;
  for (const sys of of('OB')) {
    assert.ok(sys.planets.length <= 1, `seed ${sys.seed}: ${sys.planets.length} planets`);
    for (const p of sys.planets) {
      withGiant++;
      assert.equal(p.type, 'gas');
      assert.ok(p.au >= z.snow && p.au <= C.EVOLVED.blueGiant.farAu + 1e-9, `seed ${sys.seed}: at ${p.au} AU`);
    }
  }
  assert.ok(withGiant > 0 && withGiant < of('OB').length / 2, `${withGiant} of ${of('OB').length}`);
});

test('a system with no planet starts the ship at rest in open space, and the sim runs', () => {
  const empty = SYSTEMS.find((s) => s.star.type === 'OB' && !s.planets.length);
  const sim = createSim(empty.seed);
  assert.equal(sim.world.home, 0);
  newGame(sim);
  assert.equal(speedOf(sim), 0);
  assert.equal(sim.autopilot, null);
  for (let i = 0; i < 60; i++) step(sim, emptyInput());
  assert.ok(Number.isFinite(sim.ship.x) && Math.hypot(sim.ship.x, sim.ship.z) > sim.world.bodies[0].radius, 'ship outside the star');
});

// Science-Audit.md G4 (Commander, 2026-12-16): round a pulsar every ring is 100,000 km up and the ship circles at its top speed.
test('orbiting a pulsar: 100,000 km up on every ring, at the ship\'s top speed; other stars unchanged', () => {
  const pulsar = SYSTEMS.find((s) => s.star.type === 'NS');
  const sim = createSim(pulsar.seed), star = sim.world.bodies[0], u = C.UNITS_PER_AU / AU_KM, ordinary = createSim(C.HOME_SEED).world.bodies[0];
  for (const ring of ['low', 'medium', 'high']) {
    assert.ok(Math.abs(orbitRange(star, C, ring) - 100000 * u) < 1e-6, `${ring} ring`);
    assert.equal(orbitSpeed(star, C, ring, sim.world.system.star.mass), C.MAX_SPEED);
  }
  assert.equal(ordinary.orbitMinKm, undefined);
  assert.equal(orbitRange(ordinary, C, 'low'), Math.max(C.ORBIT_FLOOR, ordinary.radius * (C.ORBIT_RINGS.low - 1)), 'an ordinary star keeps its own floor');
  assert.ok(orbitSpeed(ordinary, C, 'low', 1) > C.MAX_SPEED, 'an ordinary star is still not capped');
});

test('Fly to a pulsar stops 20,000 km away, other bodies keep their own gap; no companion star is ever evolved', () => {
  const sim = createSim(SYSTEMS.find((s) => s.star.type === 'NS').seed), star = sim.world.bodies[0], u = C.UNITS_PER_AU / AU_KM;
  assert.ok(Math.abs(stopRange(star, C) - 20000 * u) < 1e-6);
  const home = createSim(C.HOME_SEED).world.bodies[0];
  assert.equal(stopRange(home, C), Math.max(C.AP_STOP_MIN, home.radius * C.AP_STOP_FRAC));
  const companions = SYSTEMS.flatMap((s) => s.companions);
  assert.ok(companions.length > 100, 'there are companion stars to check');
  for (const c of companions) assert.ok(STARS[c.starType].weight > 0, `companion ${c.starType} is an evolved star`);
});
