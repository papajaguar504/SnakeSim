// Spin and tilt: turns at a true rate about a tilted axis; locked bodies keep one face inward.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../core/sim.js';
import { CONFIG as C } from '../core/config.js';
import { spinAngle, flattening, GIANTS } from '../core/spin.js';
import { orbitPosition, generateSystem } from '../core/system.js';
import { orbitPlane } from '../core/world.js';
import { bodyDetails } from '../core/science.js';

const worlds = () => [1, 2, 3, 42283, 900].map((seed) => createSim(seed).world);

test('every planet and moon has a spin, the same for the same seed, within the stated ranges', () => {
  assert.deepEqual(createSim(42283).world.bodies.map((b) => b.spin), createSim(42283).world.bodies.map((b) => b.spin));
  for (const w of worlds()) {
    for (const b of w.bodies.filter((x) => x.def)) {
      const s = b.spin;
      if (b.kind === 'moon') assert.ok(s.locked);
      if (s.locked) { assert.equal(s.period, b.def.period); assert.equal(s.tilt, 0); continue; }
      const [lo, hi] = GIANTS.includes(b.type) ? C.GIANT_DAY_HOURS : C.ROCKY_DAY_HOURS;
      assert.ok(s.period >= lo * 3600 && s.period <= hi * 3600, b.name);
      assert.ok(s.tilt >= 0 && s.tilt <= Math.PI, b.name);
    }
  }
});

// Turn a direction by a lean: by `tilt` about the level line toward `node` (Rodrigues), as the drawing does.
function leant(f, lean) {
  if (!lean) return f;
  const { tilt, node } = lean, k = [Math.cos(node), 0, Math.sin(node)], dot = k[0] * f[0] + k[2] * f[2];
  const cross = [-k[2] * f[1], k[2] * f[0] - k[0] * f[2], k[0] * f[1]];
  return f.map((x, i) => x * Math.cos(tilt) + cross[i] * Math.sin(tilt) + k[i] * dot * (1 - Math.cos(tilt)));
}

test('a locked body keeps the same face to what it orbits, all the way round', () => {
  let seen = 0;
  for (const w of worlds()) {
    for (const b of w.bodies.filter((x) => x.spin?.locked)) {
      for (const share of [0, 0.3, 0.77, 5.5]) {
        const t = share * b.def.period, a = -spinAngle(b.spin, t);
        // where local +x points after turning about y by a
        // ...then leaning with the planet, as the drawing does for a giant's moon
        const face = leant(leant([Math.cos(a), 0, -Math.sin(a)], b.def.lean), b.def.base || orbitPlane(b.def));
        const at = orbitPosition(b.def, b.def.phase + 2 * Math.PI * share);
        const toward = -(face[0] * at.x + face[1] * at.y + face[2] * at.z) / Math.hypot(at.x, at.y, at.z);
        assert.ok(toward > 0.999, `${b.name} at ${share}: ${toward}`);
        seen++;
      }
    }
  }
  assert.ok(seen > 0);
});

test('one day turns a body exactly once, and Details states day length and tilt', () => {
  const w = createSim(42283).world, home = w.bodies[w.home];
  assert.ok(Math.abs(spinAngle(home.spin, home.spin.period) - spinAngle(home.spin, 0)) < 1e-9);
  const rows = new Map(bodyDetails(home, w, C));
  assert.match(rows.get('Day length'), /hours|locked/);
  assert.match(rows.get('Axial tilt'), /degrees/);
});

test('giants are squashed by their spin, rocky worlds are not, and nothing is drawn outside its radius', () => {
  // Jupiter's own numbers: 9.9 h day, 318 Earth masses, 11.0 Earth radii. Measured flattening 0.065.
  const jupiter = flattening({ type: 'gas', radiusE: 10.97, massE: 317.8 }, { period: 9.93 * 3600 }, C);
  assert.ok(Math.abs(jupiter - 0.065) < 0.006, `Jupiter ${jupiter}`);
  let giants = 0;
  for (const w of worlds()) {
    for (const b of w.bodies.filter((x) => x.def)) {
      if (!GIANTS.includes(b.type)) { assert.equal(b.flat, 0); assert.equal(b.radius, b.def.radius); continue; }
      giants++;
      assert.ok(b.flat >= 0 && b.flat <= C.FLATTEN_MAX);
      assert.ok(Math.abs(b.radius ** 3 * (1 - b.flat) - b.def.radius ** 3) < 1e-6 * b.def.radius ** 3, 'equator radius, same volume');
    }
  }
  assert.ok(giants > 0);
});

test("a giant's moons circle over its equator", () => {
  let seen = 0;
  for (const w of worlds()) {
    for (const m of w.bodies.filter((x) => x.kind === 'moon' && GIANTS.includes(w.bodies[x.parent].type))) {
      const { tilt, node } = w.bodies[m.parent].spin;
      // the planet's axis: upright, tipped by `tilt` about (cos node, 0, sin node)
      const axis = leant([-Math.sin(node) * Math.sin(tilt), Math.cos(tilt), Math.cos(node) * Math.sin(tilt)], m.def.base);
      for (const th of [0, 1.3, 2.9, 4.4]) {
        const p = orbitPosition(m.def, th), off = (p.x * axis[0] + p.y * axis[1] + p.z * axis[2]) / m.def.a;
        assert.ok(Math.abs(off) <= Math.sin(Math.abs(m.def.incl)) + 1e-9, `${m.name}: ${off}`);
        assert.ok(Math.abs(Math.hypot(p.x, p.y, p.z) / m.def.a - 1) < 1e-9, m.name);
      }
      seen++;
    }
  }
  assert.ok(seen > 0);
});

test('orbit tilts stay in their ranges, and about one system in fifty is disturbed', () => {
  const N = 5000, deg = 180 / Math.PI;
  let disturbed = 0, calm = 0, sum = 0;
  for (let seed = 1; seed <= N; seed++) {
    const { planets } = generateSystem(seed, C), tilts = planets.map((p) => p.incl * deg);
    if (tilts.every((t) => t >= C.TILT_DISTURBED[0])) {
      disturbed++;
      assert.ok(tilts.every((t) => t <= C.TILT_DISTURBED[1]), `seed ${seed}`);
      continue;
    }
    for (const [i, t] of tilts.entries()) {
      assert.ok(t >= 0 && t <= C.TILT_LOOSE[1], `seed ${seed}: ${t}`);
      const p = planets[i];
      if (planets.length > C.TILT_FEW_PLANETS && p.type !== 'gas' && p.au > 0.05) { assert.ok(t <= C.TILT_CROWDED[1], `seed ${seed}: ${t}`); sum += t; calm++; }
    }
  }
  assert.ok(Math.abs(disturbed / N - C.TILT_DISTURBED_SHARE) < 0.01, `${disturbed}`);
  assert.ok(sum / calm > 1.2 && sum / calm < 2.3, `usual ordinary tilt ${sum / calm}`);
});

// The frozen-generator test does not look at tilts, so they are pinned here
test('the tilts of a known seed do not drift', () => {
  const tilts = generateSystem(42283, C).planets.map((p) => (p.incl * 180 / Math.PI).toFixed(2)).join(' ');
  assert.equal(tilts, '2.29 2.69 1.90 1.93 1.61 6.55 3.80 1.84');
});
