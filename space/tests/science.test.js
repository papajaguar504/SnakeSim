// The science behind the Details window, checked against the Solar System.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STARS, zones, periodYears, equilibriumTemp, bodyDetails, fmtDistance, orbitalFloorKm, isOldIce, sunShare, shadowCasters } from '../core/science.js';
import { CONFIG, VIEW } from '../core/config.js';
import { TYPES } from '../core/planets.js';
import { floorRange, orbitRange, orbitSpeed } from '../core/autopilot.js';
import { createSim, step, emptyInput } from '../core/sim.js';

test('a Sun-like star gives Earth a one year orbit, about 255 K, inside the habitable zone', () => {
  assert.ok(Math.abs(periodYears(1, 1) - 1) < 1e-9);
  assert.ok(Math.abs(periodYears(5.2, 1) - 11.86) < 0.05, 'Jupiter');
  assert.ok(Math.abs(equilibriumTemp(1, 1) - 255) < 2);
  const z = zones({ lum: 1, teff: 5780 });   // the Sun itself: the published 0.99 to 1.70 AU
  assert.ok(Math.abs(z.hzIn - 0.99) < 0.005 && Math.abs(z.hzOut - 1.70) < 0.01 && z.snow > 2.5, `${z.hzIn} ${z.hzOut}`);
});

test('nothing but the star is circled faster than the ship can fly', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const { world } = createSim(seed);
    for (const b of world.bodies.filter((x) => x.def))
      for (const ring of ['low', 'medium', 'high']) assert.ok(orbitSpeed(b, CONFIG, ring) <= CONFIG.MAX_SPEED, `${seed} ${b.name} ${ring}`);
  }
});

test('every body in a system has details', () => {
  const sim = createSim(1234);
  for (const b of sim.world.bodies) {
    const rows = bodyDetails(b, sim.world, sim.cfg);
    assert.equal(rows[0][0], 'Type');
    for (const [, value] of rows) assert.ok(!/NaN|undefined/.test(value), value);
  }
});

test('Details gives the orbit tilt and what it is measured from', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 100; seed++) {
    const { world, cfg } = createSim(seed);
    for (const b of world.bodies.filter((x) => x.def && x.kind !== 'star')) {   // a companion star has no tilt row
      const [, value] = bodyDetails(b, world, cfg).find(([label]) => label === 'Orbit tilt');
      const from = b.kind !== 'moon' ? "the system's plane"
        : ['gas', 'icegiant'].includes(world.bodies[b.parent].type) ? "its planet's equator" : "its planet's orbit plane";
      assert.equal(value, `${(Math.abs(b.def.incl) * 180 / Math.PI).toFixed(1)} degrees from ${from}`, b.name);
      seen.add(`${b.kind} ${from}`);
    }
  }
  assert.equal(seen.size, 4, 'planets, the asteroid and both sorts of moon');
});

test('only ice moons close to a giant are cracked; other ice worlds are old and cratered', () => {
  const look = (kind, parentType, radii) => isOldIce({ kind, type: 'ice', parent: 0, def: { a: radii } },
    { bodies: [{ type: parentType, def: { radius: 1 } }] }, CONFIG);
  assert.equal(look('moon', 'gas', 9.6), false, 'Europa');
  assert.equal(look('moon', 'gas', 26.9), true, 'Callisto');
  assert.equal(look('moon', 'icegiant', 8), false);
  assert.equal(look('planet', 'star', 1), true);
  assert.equal(isOldIce({ type: 'barren' }, {}, CONFIG), false);
  assert.ok(VIEW.SURFACE.kinds.ice.old.paint);
});

test('star colours run from orange to blue-white with temperature', () => {
  const bluer = ['M', 'K', 'G', 'F', 'A'].map((t) => (STARS[t].color & 0xff) / (STARS[t].color >> 16));
  bluer.slice(1).forEach((v, i) => assert.ok(v > bluer[i], 'MKGFA'[i + 1]));
});

test('eclipses: total, ringed, partial and none', () => {
  assert.equal(sunShare(1, 1, 2), 1, 'discs apart');
  assert.equal(sunShare(1, 2, 0.5), 0, 'umbra');
  assert.equal(sunShare(1, 0.5, 0), 0.75, 'a ring of star round a small body');
  assert.ok(Math.abs(sunShare(1, 1, 1) - 0.609) < 0.001, 'half way');
  let last = 0;
  for (let d = 0; d <= 2.5; d += 0.1) { const v = sunShare(1, 1.2, d); assert.ok(v >= last && v <= 1, `${d}`); last = v; }
});

test('a planet is shaded by its moons and a moon by its planet', () => {
  const { world } = createSim(42283), planet = world.bodies.find((b) => b.kind === 'planet' && b.def.moons.length);
  const moons = shadowCasters(planet, world.bodies);
  assert.equal(moons.length, planet.def.moons.length);
  assert.deepEqual(shadowCasters(moons[0], world.bodies), [planet]);
  assert.deepEqual(shadowCasters(world.bodies[0], world.bodies), []);
  for (const b of world.bodies) assert.ok(shadowCasters(b, world.bodies).length <= 6, b.name);
});

test('distances read in AU when large and in km when small', () => {
  assert.equal(fmtDistance(2500000, 2500000), '1.00 AU');
  assert.equal(fmtDistance(6420, 2500000), '384,173 km');
});

test('orbital floors: air and gravity set them, airless worlds get 50 km, the star has none', () => {
  const floor = (type, kind = 'planet', massE = 1, radiusE = 1) => orbitalFloorKm({ kind, type, def: { massE, radiusE } }, CONFIG);
  assert.equal(Math.round(floor('temperate')), 170);
  assert.equal(Math.round(floor('temperate', 'planet', 2)), 85, 'twice the gravity, half the floor');
  for (const type of Object.keys(TYPES)) assert.ok(floor(type) > 0, type);
  for (const type of ['barren', 'ice', 'lava', 'asteroid']) assert.equal(floor(type), 50, type);
  assert.equal(floor('ice', 'moon'), 50);
  assert.equal(orbitalFloorKm({ kind: 'star' }, CONFIG), null);
});

test('Details shows the orbital floor, Orbit Low sits on it, and the ship cannot go under it', () => {
  const sim = createSim(42283), c = sim.cfg;
  for (const b of sim.world.bodies.filter((x) => x.def)) {
    const floor = floorRange(b, c);
    assert.ok(bodyDetails(b, sim.world, c).some(([label]) => label === 'Orbital floor'), b.name);
    assert.equal(orbitRange(b, c, 'low'), floor, b.name);
    assert.ok(orbitRange(b, c, 'medium') >= floor, b.name);
    Object.assign(sim.ship, { x: b.x + b.radius, y: b.y, z: b.z, vx: 0, vy: 0, vz: 0 });
    step(sim, emptyInput());
    assert.ok(Math.hypot(sim.ship.x - b.x, sim.ship.y - b.y, sim.ship.z - b.z) - b.radius > floor * 0.99, b.name);
  }
});
