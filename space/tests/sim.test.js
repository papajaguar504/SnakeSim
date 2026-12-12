import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../core/config.js';
import { createSim, step, emptyInput, heading, speedOf, distFromCenter, resetShip, changeWarp, cycleTarget, setTarget, targetInfo, engageAutopilot, engageOrbit, stopShip } from '../core/sim.js';
import { generateSystem, planetAt, GENERATOR_VERSION } from '../core/system.js';
import { bodyVelocity } from '../core/world.js';
import { orbitRange, orbitSpeed } from '../core/autopilot.js';
import { rng, deriveSeed } from '../core/rng.js';

const STEPS = (sec) => Math.round(sec / C.STEP);
// Most flight tests want a clean start at the origin facing -Z, not the home spawn.
const NO_COLLIDE = { ...C, COLLISIONS: false };   // the origin is inside the star, so flight-physics tests switch collisions off
const fresh = (seed = 1) => { const s = createSim(seed, NO_COLLIDE); resetShip(s, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }); return s; };
function run(sim, sec, patch = {}) {
  const input = { ...emptyInput(), ...patch };
  for (let i = 0; i < STEPS(sec); i++) step(sim, input);
  return sim;
}
const snapshot = (sim) => JSON.stringify([sim.t, sim.ship]);

test('same seed and same inputs give identical results', () => {
  const script = (sim) => { run(sim, 2, { thrust: 1, side: 1 }); run(sim, 1, { cruise: true, turn: 1 }); run(sim, 3, { reverse: 1, boost: true }); return sim; };
  assert.equal(snapshot(script(fresh(7))), snapshot(script(fresh(7))));
});

test('different input gives different results', () => {
  assert.notEqual(snapshot(run(fresh(7), 2, { thrust: 1 })), snapshot(run(fresh(7), 2, { reverse: 1 })));
});

test('seeded streams are repeatable and separate', () => {
  const a = rng(deriveSeed(1234, 'planets')), b = rng(deriveSeed(1234, 'planets')), c = rng(deriveSeed(1234, 'sky'));
  const A = [a(), a(), a()], B = [b(), b(), b()], Cc = [c(), c(), c()];
  assert.deepEqual(A, B);
  assert.notDeepEqual(A, Cc);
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
  const sim = run(fresh(1), 10, { thrust: 1 });
  assert.ok(Math.abs(speedOf(sim) - C.MAX_SPEED) < 1e-6, `speed ${speedOf(sim)}`);
  assert.ok(sim.ship.z < -100, 'moved forward (-Z)');
});

test('strafe distance matches the closed-form drag model (within 2%)', () => {
  // hold D 1.5 s then coast 2.5 s: x = a/k*(t-(1-e^-kt)/k) + v/k*(1-e^-k*2.5), a=THRUST*STRAFE, k=DRAG
  const sim = fresh(1); run(sim, 1.5, { side: 1 }); run(sim, 2.5);
  const a = C.THRUST * C.STRAFE, k = C.DRAG, t = 1.5, v = a / k * (1 - Math.exp(-k * t));
  const expected = a / k * (t - (1 - Math.exp(-k * t)) / k) + v / k * (1 - Math.exp(-k * 2.5));
  assert.ok(Math.abs(sim.ship.x - expected) < expected * 0.02, `x ${sim.ship.x} vs ${expected}`);   // fixed-step vs continuous maths
  assert.ok(Math.abs(sim.ship.z) < 1e-9 && sim.ship.yaw === 0, 'no forward motion and no turning');
});

test('W+D without the right mouse turns the ship; with it, strafes', () => {
  const turned = run(fresh(1), 2.5, { thrust: 1, side: 1 });
  assert.ok(turned.ship.yaw < -0.5, `yaw ${turned.ship.yaw}`);
  const strafed = run(fresh(1), 2.5, { thrust: 1, side: 1, steering: true });
  assert.ok(Math.abs(strafed.ship.yaw) < 1e-12, 'heading unchanged');
  assert.ok(strafed.ship.x > 100, `strafed right, x ${strafed.ship.x}`);
});

test('boost raises the cap, and releasing it eases back down instead of snapping', () => {
  const sim = run(fresh(1), 10, { thrust: 1, boost: true });
  assert.ok(Math.abs(speedOf(sim) - C.MAX_SPEED * C.BOOST) < 1e-6, `boosted ${speedOf(sim)}`);
  run(sim, 0.1, { thrust: 1 });
  assert.ok(speedOf(sim) > C.MAX_SPEED * 1.2, 'still above the cap just after release');
  run(sim, 6, { thrust: 1 });
  assert.ok(Math.abs(speedOf(sim) - C.MAX_SPEED) < 0.5, `settled ${speedOf(sim)}`);
});

test('D alone strafes and does not turn', () => {
  const sim = run(fresh(1), 2, { side: 1 });
  assert.ok(sim.ship.x > 60 && sim.ship.yaw === 0);
});

test('mouse steering changes heading but not speed', () => {
  const sim = fresh(1);
  step(sim, { ...emptyInput(), steerYaw: 0.5, steerPitch: 5 });
  assert.ok(Math.abs(sim.ship.yaw - 0.5) < 1e-12);
  assert.equal(sim.ship.pitch, C.MAX_PITCH, 'pitch clamped');
  assert.equal(speedOf(sim), 0);
});

test('cruise builds to cruise speed along the nose and sheds it smoothly after release', () => {
  const sim = run(fresh(1), 10, { cruise: true });
  assert.ok(Math.abs(speedOf(sim) - C.CRUISE_SPEED) < 5, `speed ${speedOf(sim)}`);
  run(sim, 0.5);
  assert.ok(speedOf(sim) > C.MAX_SPEED * 2, 'not an instant stop');
  run(sim, 8);
  assert.ok(speedOf(sim) <= C.MAX_SPEED + 1, `speed after dropout ${speedOf(sim)}`);
});

test('the ship slides along the edge of space and never leaves it', () => {
  const sim = fresh(1);
  sim.ship.z = -(C.R - 10);
  run(sim, 20, { cruise: true });
  assert.ok(distFromCenter(sim) <= C.R + 1e-6);
});

test('simulation time advances by the fixed step', () => {
  const sim = run(fresh(1), 1);
  assert.ok(Math.abs(sim.t - STEPS(1) * C.STEP) < 1e-9);
});

test('a system is generated from the seed, and the generator version is recorded', () => {
  const a = generateSystem(1234, C), b = generateSystem(1234, C), c = generateSystem(99, C);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(a.version, GENERATOR_VERSION);
  assert.ok(['M', 'K', 'G', 'F', 'A'].includes(a.star.type));
});

test('every seed gives a sane system: planets spaced outward, clear of the star, inside the space', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const sys = generateSystem(seed, C);
    assert.ok(sys.planets.length >= 4 && sys.planets.length <= 8, `seed ${seed}: ${sys.planets.length} planets`);
    let last = 0;
    for (const p of sys.planets) {
      assert.ok(p.a > last * 1.2, `seed ${seed}: orbits too close`);
      assert.ok(p.a > sys.star.radius * 3, `seed ${seed}: orbit inside the star`);
      assert.ok(p.a <= C.R * C.ORBIT_MAX_FRAC + 1e-9, `seed ${seed}: orbit outside the space`);
      assert.ok(p.radius > 0 && p.radius < p.a / 20, `seed ${seed}: planet size`);
      last = p.a;
    }
  }
});

test('planets stay on their orbit radius and come back after one period', () => {
  const sys = generateSystem(5, C);
  for (const p of sys.planets) {
    for (const t of [0, 123.4, 5000, 77777]) { const q = planetAt(p, t); assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z) - p.a) < 1e-6 * p.a); }
    const q0 = planetAt(p, 10), q1 = planetAt(p, 10 + p.period);
    assert.ok(Math.hypot(q1.x - q0.x, q1.y - q0.y, q1.z - q0.z) < 1e-6 * p.a, 'returns after one period');
  }
});

test('outer planets take longer to orbit (period grows with radius)', () => {
  const ps = generateSystem(5, C).planets;
  for (let i = 1; i < ps.length; i++) assert.ok(ps[i].period > ps[i - 1].period);
});

test('world time warp moves the planets but never the ship physics', () => {
  const run1 = (scale) => { const s = createSim(3, NO_COLLIDE); s.clock.scale = scale; resetShip(s, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }); run(s, 3, { thrust: 1 }); return s; };
  const a = run1(1), b = run1(1000);
  assert.deepEqual(a.ship, b.ship, 'ship is identical');
  assert.ok(Math.abs(b.worldT - a.worldT * 1000) < 1e-6, 'world time is warped');
  const pa = a.world.bodies[1], pb = b.world.bodies[1];
  assert.ok(Math.hypot(pa.x - pb.x, pa.y - pb.y, pa.z - pb.z) > 1000, 'planet is somewhere else');
});

test('bodies match their rail position at world time, with the previous step kept for drawing', () => {
  const sim = createSim(3);
  run(sim, 2);
  const b = sim.world.bodies[1], q = planetAt(b.def, sim.worldT);
  assert.ok(Math.hypot(b.x - q.x, b.y - q.y, b.z - q.z) < 1e-9);
  assert.ok(Math.hypot(b.x - b.prev.x, b.y - b.prev.y, b.z - b.prev.z) > 0, 'moved during the last step');
});

test('time warp steps through the levels and stops at the ends', () => {
  const sim = createSim(1);
  const seen = [sim.clock.scale];
  for (let i = 0; i < 6; i++) { changeWarp(sim, 1); seen.push(sim.clock.scale); }
  assert.deepEqual(seen, [1, 10, 100, 1000, 1000, 1000, 1000]);
  for (let i = 0; i < 6; i++) changeWarp(sim, -1);
  assert.equal(sim.clock.scale, 1);
});

test('the home spawn puts the ship near the first planet, between it and the star, facing it', () => {
  const sim = createSim(1234), s = sim.ship, p = sim.world.bodies[1];
  const d = Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z);
  assert.ok(Math.abs(d - C.SPAWN_GAP) < 1000, `distance to planet ${d}`);
  assert.ok(Math.hypot(s.x, s.y, s.z) < Math.hypot(p.x, p.y, p.z), 'on the star side');
  const { fwd } = heading(s.yaw, s.pitch), ux = (p.x - s.x) / d, uy = (p.y - s.y) / d, uz = (p.z - s.z) / d;
  assert.ok(fwd.x * ux + fwd.y * uy + fwd.z * uz > 0.99, 'facing the planet');
  assert.equal(speedOf(sim), 0);
});

test('target cycling goes through the planets, then the star, then none, then wraps', () => {
  const sim = createSim(1), n = sim.world.system.planets.length, seen = [];
  for (let i = 0; i < n + 3; i++) { cycleTarget(sim); seen.push(sim.target); }
  const planets = Array.from({ length: n }, (_, i) => i + 1);
  assert.deepEqual(seen, [...planets, 0, null, 1]);
});

test('setTarget accepts real ids and clears on anything else', () => {
  const sim = createSim(1);
  setTarget(sim, 2); assert.equal(sim.target, 2);
  setTarget(sim, 999); assert.equal(sim.target, null);
  setTarget(sim, 0); assert.equal(sim.target, 0);
  setTarget(sim, null); assert.equal(sim.target, null);
  assert.equal(targetInfo(sim), null);
});

test('target info: range is to the surface, bearing is ~0 facing it and ~180 with it behind', () => {
  const sim = createSim(1234), p = sim.world.bodies[1];
  setTarget(sim, 1);
  let ti = targetInfo(sim);
  assert.ok(ti.bearing < 0.15, `bearing ${ti.bearing}`);
  const d = Math.hypot(p.x - sim.ship.x, p.y - sim.ship.y, p.z - sim.ship.z);
  assert.ok(Math.abs(ti.range - (d - p.radius)) < 1e-6);
  setTarget(sim, 0);   // the star is behind the spawn point
  ti = targetInfo(sim);
  assert.ok(ti.bearing > 2.9, `bearing ${ti.bearing}`);
  sim.ship.x = p.x; sim.ship.y = p.y; sim.ship.z = p.z; setTarget(sim, 1);
  assert.equal(targetInfo(sim).range, 0, 'range never goes negative');
});

// GOLDEN: pins what generator version 1 produces. If this fails you changed the generator. Once saves exist that
// breaks them: bump GENERATOR_VERSION and keep the old generator, do not just update these numbers.
test('generator v1 is frozen: known seeds give known systems', () => {
  const sig = (seed) => { const s = generateSystem(seed, C); return `${s.star.type} ${s.planets.map((p) => Math.round(p.a) + (p.gas ? 'G' : 'r')).join(' ')}`; };
  assert.equal(GENERATOR_VERSION, 1);
  assert.equal(sig(1234), 'K 26445r 34460r 49300r 66438r 91914G 126224G');
  assert.equal(sig(1), 'F 28496r 41039r 59041r 84612G 116685G');
  assert.equal(sig(99), 'F 26312r 34372r 48652r 70397G 96275G 127100G');
});

// Fly the ship straight at body `id` and report the closest it ever got and how fast it ended up moving.
function rammingRun(id, inputPatch, seconds) {
  const sim = createSim(1234), b = sim.world.bodies.find((x) => x.id === id);
  sim.clock.scale = 0;   // freeze the planets so the target holds still
  const d = Math.hypot(b.x, b.y, b.z) || 1, aimFrom = id === 0 ? { x: 20000, y: 0, z: 0 } : { x: b.x * (1 - 8000 / d), y: b.y * (1 - 8000 / d), z: b.z * (1 - 8000 / d) };
  const dx = b.x - aimFrom.x, dy = b.y - aimFrom.y, dz = b.z - aimFrom.z, L = Math.hypot(dx, dy, dz);
  resetShip(sim, { ...aimFrom, yaw: Math.atan2(-dx, -dz), pitch: Math.asin(dy / L) });
  let closest = Infinity;
  for (let i = 0; i < Math.round(seconds / C.STEP); i++) {
    step(sim, { ...emptyInput(), ...inputPatch }, C.STEP);
    closest = Math.min(closest, Math.hypot(sim.ship.x - b.x, sim.ship.y - b.y, sim.ship.z - b.z) - b.radius);
  }
  return { sim, closest, body: b };
}

test('flying into a planet stops at the surface, never inside', () => {
  const { closest } = rammingRun(1, { thrust: 1 }, 120);
  assert.ok(closest >= C.COLLIDE_MARGIN - 1e-6, `closest approach ${closest}`);
  assert.ok(closest < C.COLLIDE_MARGIN + 50, 'it actually reached the surface');
});

test('cruising into a planet or the star does not tunnel through', () => {
  for (const id of [1, 3, 0]) {
    const { closest } = rammingRun(id, { cruise: true }, 60);
    assert.ok(closest >= C.COLLIDE_MARGIN - 1e-6, `body ${id}: closest ${closest}`);
  }
});

test('after hitting a body the ship has no speed left pointing into it', () => {
  const { sim, body } = rammingRun(2, { thrust: 1 }, 120);
  const s = sim.ship, d = Math.hypot(s.x - body.x, s.y - body.y, s.z - body.z);
  const into = (s.vx * (body.x - s.x) + s.vy * (body.y - s.y) + s.vz * (body.z - s.z)) / d;
  assert.ok(into < 1, `speed into the body ${into}`);
});

// ---- fly-to autopilot ----
const IDLE = emptyInput();
// Engage fly-to on body `id` and run until it reports arrival (or time runs out).
function flyTo(id, { pose, seconds = 400, seed = 1234 } = {}) {
  const sim = createSim(seed);
  if (pose) resetShip(sim, pose);
  setTarget(sim, id);
  assert.equal(engageAutopilot(sim), true);
  let closest = Infinity, t = 0;
  for (; t < seconds && !sim.autopilot.arrived; t += C.STEP) {
    step(sim, IDLE, C.STEP);
    closest = Math.min(closest, targetInfo(sim).range);
  }
  return { sim, closest, seconds: t };
}
const stopGap = (sim) => Math.max(C.AP_STOP_MIN, targetInfo(sim).body.radius * C.AP_STOP_FRAC);
const relSpeed = (sim) => {   // ship speed relative to the target body
  const b = targetInfo(sim).body, v = bodyVelocity(b, sim.worldT), s = sim.ship;
  return Math.hypot(s.vx - v.x, s.vy - v.y, s.vz - v.z);
};
// After arriving, keep running and check it keeps station: stays near the stopping range, still matched, still engaged.
function holdsStation(sim, seconds = 90) {
  const gap = stopGap(sim);
  for (let t = 0; t < seconds; t += C.STEP) {
    step(sim, IDLE, C.STEP);
    const r = targetInfo(sim).range;
    assert.ok(r > gap - 3 * C.AP_ARRIVE && r < gap + 3 * C.AP_ARRIVE, `drifted to ${r} (gap ${gap}) after ${t.toFixed(1)}s`);
  }
  assert.ok(sim.autopilot, 'still engaged');
  assert.ok(relSpeed(sim) < 5, `relative speed ${relSpeed(sim)}`);
}

test('fly-to needs a target', () => {
  const sim = createSim(1);
  assert.equal(engageAutopilot(sim), false);
  assert.equal(sim.autopilot, null);
});

test('fly-to from the spawn arrives near the planet, never touches it, then holds station', () => {
  const { sim, closest, seconds } = flyTo(1);
  assert.ok(sim.autopilot.arrived, `not there after ${seconds}s`);
  assert.ok(closest >= stopGap(sim) - 3 * C.AP_ARRIVE, `closest ${closest}, gap ${stopGap(sim)}`);
  holdsStation(sim);
});

test('fly-to can park beside a planet that moves faster than the ship\'s top speed', () => {
  const sim0 = createSim(1234), b = sim0.world.bodies[1];
  assert.ok(Math.hypot(...Object.values(bodyVelocity(b, 0))) > C.MAX_SPEED, 'planet 1 outruns normal flight');
  const { sim } = flyTo(1);
  assert.ok(sim.autopilot.arrived);
  holdsStation(sim);
});

test('fly-to crosses the whole system to the outermost planet and holds station there', () => {
  const sim0 = createSim(1234), outer = sim0.world.bodies.length - 1;
  const { sim, seconds } = flyTo(outer, { seconds: 600 });
  assert.ok(sim.autopilot.arrived, `not there after ${seconds}s`);
  assert.ok(seconds < 330, `took ${seconds}s`);   // cruise is 500 since 2026-12-12; warp is the quick way
  holdsStation(sim);
});

test('fly-to the star stops well outside it', () => {
  const { sim, closest } = flyTo(0, { pose: { x: 20000, y: 0, z: 0, yaw: 0, pitch: 0 } });
  assert.ok(sim.autopilot.arrived);
  assert.ok(closest >= stopGap(sim) - 3 * C.AP_ARRIVE && closest > 1000, `closest ${closest}`);
  holdsStation(sim, 30);
});

test('fly-to turns around first when the target is behind', () => {
  const sim0 = createSim(1234), p = sim0.world.bodies[1];
  const { sim, closest } = flyTo(1, { pose: { x: p.x, y: p.y + 6000, z: p.z, yaw: 0, pitch: 0 } });   // above the planet, facing -Z
  assert.ok(sim.autopilot.arrived);
  assert.ok(closest >= stopGap(sim) - 3 * C.AP_ARRIVE);
});

test('any manual flying input cancels fly-to, but boost and looking around do not', () => {
  for (const key of ['thrust', 'reverse', 'side', 'turn', 'pitch', 'cruise', 'steering']) {
    const sim = createSim(1234); setTarget(sim, 1); engageAutopilot(sim);
    step(sim, { ...emptyInput(), [key]: key === 'side' || key === 'turn' || key === 'pitch' ? 1 : true }, C.STEP);
    assert.equal(sim.autopilot, null, `${key} should cancel`);
  }
  const sim = createSim(1234); setTarget(sim, 1); engageAutopilot(sim);
  step(sim, { ...emptyInput(), boost: true }, C.STEP);
  assert.ok(sim.autopilot, 'boost alone keeps it running');
});

test('changing or clearing the target, stopping, or resetting cancels fly-to', () => {
  const make = () => { const s = createSim(1234); setTarget(s, 1); engageAutopilot(s); return s; };
  let s = make(); cycleTarget(s); step(s, IDLE, C.STEP); assert.equal(s.autopilot, null);
  s = make(); setTarget(s, null); step(s, IDLE, C.STEP); assert.equal(s.autopilot, null);
  s = make(); stopShip(s); assert.equal(s.autopilot, null);
  s = make(); resetShip(s); assert.equal(s.autopilot, null);
});

test('fly-to is deterministic', () => {
  const a = flyTo(2, { seconds: 120 }).sim.ship, b = flyTo(2, { seconds: 120 }).sim.ship;
  assert.deepEqual(a, b);
});

test('fly-to from too close backs off to the stopping range', () => {
  const sim = createSim(1234), b = sim.world.bodies[1];
  setTarget(sim, 1);
  resetShip(sim, { x: b.x + b.radius + 100, y: b.y, z: b.z, yaw: 0, pitch: 0 });
  engageAutopilot(sim);
  for (let i = 0; i < 60 * 30; i++) step(sim, IDLE, C.STEP);
  assert.ok(sim.autopilot.arrived);
  assert.ok(Math.abs(targetInfo(sim).range - stopGap(sim)) < 3 * C.AP_ARRIVE);
});

// ---- orbit ----
// Run orbit mode on body `id`, then watch `watch` seconds of the circle. Everything is measured in the target's frame.
function orbitRun(id, { pose, watch = 300, seconds = 600, ring = 'medium' } = {}) {
  const sim = createSim(1234);
  if (pose) resetShip(sim, pose);
  setTarget(sim, id);
  assert.equal(engageOrbit(sim, ring), true);
  let t = 0;
  for (; t < seconds && !sim.autopilot.arrived; t += C.STEP) step(sim, IDLE, C.STEP);
  assert.ok(sim.autopilot.arrived, `never reached orbit after ${seconds}s`);
  const b = targetInfo(sim).body, want = orbitRange(b, C, ring), speed = orbitSpeed(b, C, ring);
  for (let w = 0; w < 10; w += C.STEP) step(sim, IDLE, C.STEP);   // let the last of the approach die away
  let minR = Infinity, maxR = -Infinity, sweep = 0, last = null, minRel = Infinity, maxRel = 0;
  for (let w = 0; w < watch; w += C.STEP) {
    step(sim, IDLE, C.STEP);
    const rx = sim.ship.x - b.x, ry = sim.ship.y - b.y, rz = sim.ship.z - b.z;
    const range = Math.hypot(rx, ry, rz) - b.radius;
    minR = Math.min(minR, range); maxR = Math.max(maxR, range);
    const ang = Math.atan2(rz, rx);
    if (last !== null) sweep += Math.atan2(Math.sin(ang - last), Math.cos(ang - last));
    last = ang;
    const rel = relSpeed(sim); minRel = Math.min(minRel, rel); maxRel = Math.max(maxRel, rel);
  }
  return { sim, want, speed, minR, maxR, sweep, minRel, maxRel };
}

test('orbit needs a target', () => {
  const sim = createSim(1);
  assert.equal(engageOrbit(sim), false);
  assert.equal(sim.autopilot, null);
});

test('orbit circles a planet: steady range, steady speed, goes all the way round', () => {
  const r = orbitRun(2);
  assert.ok(r.minR > r.want - 100 && r.maxR < r.want + 100, `range ${r.minR}..${r.maxR}, wanted ${r.want}`);
  assert.ok(r.minRel > r.speed - 10 && r.maxRel < r.speed + 10, `speed ${r.minRel}..${r.maxRel}`);
  assert.ok(Math.abs(r.sweep) > 2 * Math.PI, `swept ${r.sweep} rad in 300 s`);
});

test('orbit works around a planet that moves faster than the ship\'s top speed', () => {
  const r = orbitRun(1);
  assert.ok(r.minR > r.want - 100 && r.maxR < r.want + 100, `range ${r.minR}..${r.maxR}, wanted ${r.want}`);
  assert.ok(Math.abs(r.sweep) > 2 * Math.PI);
});

test('orbit around the star stays well outside it', () => {
  const r = orbitRun(0, { pose: { x: 20000, y: 0, z: 0, yaw: 0, pitch: 0 }, watch: 300 });
  assert.ok(r.minR > r.want - 100 && r.maxR < r.want + 100, `range ${r.minR}..${r.maxR}, wanted ${r.want}`);
  assert.ok(Math.abs(r.sweep) > Math.PI);
});

test('low, medium and high rings all hold, around a planet and the star, without touching them', () => {
  for (const id of [2, 0]) {
    let faster = Infinity;
    for (const ring of ['low', 'medium', 'high']) {
      const pose = id === 0 ? { x: 20000, y: 0, z: 0, yaw: 0, pitch: 0 } : undefined;
      const r = orbitRun(id, { ring, pose, watch: 100, seconds: 900 });
      assert.ok(r.minR > C.COLLIDE_MARGIN + 30, `body ${id} ${ring}: came within ${r.minR}`);
      assert.ok(r.minR > r.want - 100 && r.maxR < r.want + 100, `body ${id} ${ring}: range ${r.minR}..${r.maxR}, wanted ${r.want}`);
      assert.ok(r.speed < faster, 'higher rings are slower');
      faster = r.speed;
    }
  }
});

test('orbit is deterministic', () => {
  const a = orbitRun(2, { watch: 20 }).sim.ship, b = orbitRun(2, { watch: 20 }).sim.ship;
  assert.deepEqual(a, b);
});

test('manual input leaves orbit, and G or O switch between approach and orbit', () => {
  const sim = createSim(1234); setTarget(sim, 1);
  engageOrbit(sim); assert.equal(sim.autopilot.mode, 'orbit');
  engageAutopilot(sim); assert.equal(sim.autopilot.mode, 'approach');
  engageOrbit(sim); assert.equal(sim.autopilot.mode, 'orbit');
  step(sim, { ...emptyInput(), thrust: 1 }, C.STEP);
  assert.equal(sim.autopilot, null);
});
