// Spin and tilt: turns at a true rate about a tilted axis; locked bodies keep one face inward.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../core/sim.js';
import { CONFIG as C } from '../core/config.js';
import { spinAngle, GIANTS } from '../core/spin.js';
import { orbitPosition } from '../core/system.js';
import { bodyDetails } from '../core/science.js';

const worlds = () => [1, 2, 3, 481, 900].map((seed) => createSim(seed).world);

test('every planet and moon has a spin, the same for the same seed, within the stated ranges', () => {
  assert.deepEqual(createSim(481).world.bodies.map((b) => b.spin), createSim(481).world.bodies.map((b) => b.spin));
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

test('a locked body keeps the same face to what it orbits, all the way round', () => {
  let seen = 0;
  for (const w of worlds()) {
    for (const b of w.bodies.filter((x) => x.spin?.locked)) {
      for (const share of [0, 0.3, 0.77, 5.5]) {
        const t = share * b.def.period, a = -spinAngle(b.spin, t);
        // where local +x points after turning about y by a
        const face = { x: Math.cos(a), z: -Math.sin(a) };
        const at = orbitPosition(b.def, b.def.phase + 2 * Math.PI * share);
        const toward = -(face.x * at.x + face.z * at.z) / Math.hypot(at.x, at.z);
        assert.ok(toward > 0.999, `${b.name} at ${share}: ${toward}`);
        seen++;
      }
    }
  }
  assert.ok(seen > 0);
});

test('one day turns a body exactly once, and Details states day length and tilt', () => {
  const w = createSim(481).world, home = w.bodies[w.home];
  assert.ok(Math.abs(spinAngle(home.spin, home.spin.period) - spinAngle(home.spin, 0)) < 1e-9);
  const rows = new Map(bodyDetails(home, w, C));
  assert.match(rows.get('Day length'), /hours|locked/);
  assert.match(rows.get('Axial tilt'), /degrees/);
});
