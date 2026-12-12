import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../core/config.js';
import { createSim, step, emptyInput, heading, speedOf, distFromCenter } from '../core/sim.js';
import { rng, deriveSeed } from '../core/rng.js';

const STEPS = (sec) => Math.round(sec / C.STEP);
function run(sim, sec, patch = {}) {
  const input = { ...emptyInput(), ...patch };
  for (let i = 0; i < STEPS(sec); i++) step(sim, input);
  return sim;
}
const snapshot = (sim) => JSON.stringify([sim.t, sim.ship]);

test('same seed and same inputs give identical results', () => {
  const script = (sim) => { run(sim, 2, { thrust: 1, side: 1 }); run(sim, 1, { cruise: true, turn: 1 }); run(sim, 3, { reverse: 1, boost: true }); return sim; };
  assert.equal(snapshot(script(createSim(7))), snapshot(script(createSim(7))));
});

test('different input gives different results', () => {
  assert.notEqual(snapshot(run(createSim(7), 2, { thrust: 1 })), snapshot(run(createSim(7), 2, { reverse: 1 })));
});

test('seeded streams are repeatable and separate', () => {
  const a = rng(deriveSeed(1234, 'planets')), b = rng(deriveSeed(1234, 'planets')), c = rng(deriveSeed(1234, 'sky'));
  const A = [a(), a(), a()], B = [b(), b(), b()], Cc = [c(), c(), c()];
  assert.deepEqual(A, B);
  assert.notDeepEqual(A, Cc);
});

test('world is generated from the seed, planet 0 is fixed near the start', () => {
  const w1 = createSim(1234).world.bodies, w2 = createSim(1234).world.bodies, w3 = createSim(99).world.bodies;
  assert.deepEqual(w1, w2);
  assert.notDeepEqual(w1.slice(1), w3.slice(1));
  assert.deepEqual([w1[0].x, w1[0].y, w1[0].z], [4000, 500, -15000]);
  for (const b of w1) assert.ok(Math.hypot(b.x, b.y, b.z) <= C.R, 'body inside the space');
});

test('heading vectors are unit length, perpendicular, and match the conventions', () => {
  const { fwd, right, up } = heading(0.7, 0.4);
  const len = (v) => Math.hypot(v.x, v.y, v.z), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  for (const v of [fwd, right, up]) assert.ok(Math.abs(len(v) - 1) < 1e-12);
  assert.ok(Math.abs(dot(fwd, right)) < 1e-12 && Math.abs(dot(fwd, up)) < 1e-12 && Math.abs(dot(right, up)) < 1e-12);
  const h0 = heading(0, 0);
  assert.ok(h0.fwd.x === 0 && h0.fwd.y === 0 && h0.fwd.z === -1, 'facing -Z at rest');
  assert.ok(heading(0.5, 0).fwd.x < 0, 'positive yaw turns left');
});

test('holding W tops out at exactly MAX_SPEED', () => {
  const sim = run(createSim(1), 10, { thrust: 1 });
  assert.ok(Math.abs(speedOf(sim) - C.MAX_SPEED) < 1e-6, `speed ${speedOf(sim)}`);
  assert.ok(sim.ship.z < -100, 'moved forward (-Z)');
});

test('strafe distance matches the closed-form drag model (within 2%)', () => {
  // hold D 1.5 s then coast 2.5 s: x = a/k*(t-(1-e^-kt)/k) + v/k*(1-e^-k*2.5), a=THRUST*STRAFE, k=DRAG
  const sim = createSim(1); run(sim, 1.5, { side: 1 }); run(sim, 2.5);
  const a = C.THRUST * C.STRAFE, k = C.DRAG, t = 1.5, v = a / k * (1 - Math.exp(-k * t));
  const expected = a / k * (t - (1 - Math.exp(-k * t)) / k) + v / k * (1 - Math.exp(-k * 2.5));
  assert.ok(Math.abs(sim.ship.x - expected) < expected * 0.02, `x ${sim.ship.x} vs ${expected}`);   // fixed-step vs continuous maths
  assert.ok(Math.abs(sim.ship.z) < 1e-9 && sim.ship.yaw === 0, 'no forward motion and no turning');
});

test('W+D without the right mouse turns the ship; with it, strafes', () => {
  const turned = run(createSim(1), 2.5, { thrust: 1, side: 1 });
  assert.ok(turned.ship.yaw < -0.5, `yaw ${turned.ship.yaw}`);
  const strafed = run(createSim(1), 2.5, { thrust: 1, side: 1, steering: true });
  assert.ok(Math.abs(strafed.ship.yaw) < 1e-12, 'heading unchanged');
  assert.ok(strafed.ship.x > 100, `strafed right, x ${strafed.ship.x}`);
});

test('boost raises the cap, and releasing it eases back down instead of snapping', () => {
  const sim = run(createSim(1), 10, { thrust: 1, boost: true });
  assert.ok(Math.abs(speedOf(sim) - C.MAX_SPEED * C.BOOST) < 1e-6, `boosted ${speedOf(sim)}`);
  run(sim, 0.1, { thrust: 1 });
  assert.ok(speedOf(sim) > C.MAX_SPEED * 1.2, 'still above the cap just after release');
  run(sim, 6, { thrust: 1 });
  assert.ok(Math.abs(speedOf(sim) - C.MAX_SPEED) < 0.5, `settled ${speedOf(sim)}`);
});

test('D alone strafes and does not turn', () => {
  const sim = run(createSim(1), 2, { side: 1 });
  assert.ok(sim.ship.x > 60 && sim.ship.yaw === 0);
});

test('mouse steering changes heading but not speed', () => {
  const sim = createSim(1);
  step(sim, { ...emptyInput(), steerYaw: 0.5, steerPitch: 5 });
  assert.ok(Math.abs(sim.ship.yaw - 0.5) < 1e-12);
  assert.equal(sim.ship.pitch, C.MAX_PITCH, 'pitch clamped');
  assert.equal(speedOf(sim), 0);
});

test('cruise builds to cruise speed along the nose and sheds it smoothly after release', () => {
  const sim = run(createSim(1), 10, { cruise: true });
  assert.ok(Math.abs(speedOf(sim) - C.CRUISE_SPEED) < 5, `speed ${speedOf(sim)}`);
  run(sim, 0.5);
  assert.ok(speedOf(sim) > C.MAX_SPEED * 2, 'not an instant stop');
  run(sim, 8);
  assert.ok(speedOf(sim) <= C.MAX_SPEED + 1, `speed after dropout ${speedOf(sim)}`);
});

test('the ship slides along the edge of space and never leaves it', () => {
  const sim = createSim(1);
  sim.ship.z = -(C.R - 10);
  run(sim, 20, { cruise: true });
  assert.ok(distFromCenter(sim) <= C.R + 1e-6);
});

test('simulation time advances by the fixed step', () => {
  const sim = run(createSim(1), 1);
  assert.ok(Math.abs(sim.t - STEPS(1) * C.STEP) < 1e-9);
});
