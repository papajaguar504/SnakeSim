import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C, VIEW } from '../core/config.js';
import { createSim, step, emptyInput, heading, speedOf, distFromCenter, resetShip, cycleTarget, setTarget, targetInfo, engageAutopilot, engageOrbit, engageAlign, engageWarp, newGame, stopShip, starSpeed, frameBody } from '../core/sim.js';
import { generateSystem, planetAt, GENERATOR_VERSION } from '../core/system.js';
import { bodyVelocity } from '../core/world.js';
import { orbitRange, orbitSpeed, floorRange } from '../core/autopilot.js';
import { rng, deriveSeed } from '../core/rng.js';
import { TYPES, BY_STAR } from '../core/planets.js';
import { STARS, zones, equilibriumTemp, gm, EARTH_PER_SUN, YEAR_S } from '../core/science.js';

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
  assert.ok(sim.ship.z < -C.MAX_SPEED, 'moved forward (-Z)');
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
  assert.ok(strafed.ship.x > C.MAX_SPEED, `strafed right, x ${strafed.ship.x}`);
});

test('boost raises the cap, and releasing it eases back down instead of snapping', () => {
  const sim = run(fresh(1), 10, { thrust: 1, boost: true });
  assert.ok(Math.abs(speedOf(sim) - C.MAX_SPEED * C.BOOST) < 1e-6, `boosted ${speedOf(sim)}`);
  run(sim, 0.1, { thrust: 1 });
  assert.ok(speedOf(sim) > C.MAX_SPEED * 1.2, 'still above the cap just after release');
  run(sim, 6, { thrust: 1 });
  assert.ok(Math.abs(speedOf(sim) - C.MAX_SPEED) < C.MAX_SPEED * 0.01, `settled ${speedOf(sim)}`);
});

test('D alone strafes and does not turn', () => {
  const sim = run(fresh(1), 2, { side: 1 });
  assert.ok(sim.ship.x > C.MAX_SPEED * 0.6 && sim.ship.yaw === 0);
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
  assert.ok(speedOf(sim) > C.CRUISE_SPEED * 0.2, 'not an instant stop');
  run(sim, 8);
  assert.ok(speedOf(sim) <= C.MAX_SPEED * 1.01, `speed after dropout ${speedOf(sim)}`);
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
  const a = generateSystem(42283, C), b = generateSystem(42283, C), c = generateSystem(99, C);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(a.version, GENERATOR_VERSION);
  assert.ok(['M', 'K', 'G', 'F', 'A'].includes(a.star.type));
});

const SEEDS = Array.from({ length: 2000 }, (_, i) => i + 1);
const SYSTEMS = SEEDS.map((seed) => generateSystem(seed, C));
const share = (list, test) => list.filter(test).length / list.length;

test('every seed gives a sane system: planets spaced outward, clear of the star, inside the space', () => {
  for (const sys of SYSTEMS) {
    assert.ok(sys.planets.length >= (sys.star.type === 'OB' ? 0 : 1) && sys.planets.length <= 10, `seed ${sys.seed}: ${sys.planets.length} planets`);
    let last = 0;
    for (const p of sys.planets) {
      assert.ok(p.a > last, `seed ${sys.seed}: orbits out of order`);
      assert.ok(p.a > sys.star.radius * 3, `seed ${sys.seed}: orbit inside the star`);
      assert.ok(p.a < C.R / 2, `seed ${sys.seed}: orbit outside the space`);
      assert.ok(TYPES[p.type], `seed ${sys.seed}: unknown type ${p.type}`);
      last = p.a;
    }
  }
});

test('neighbours keep their distance, in mutual Hill radii: 10 for small planets, 7 where a giant is involved', () => {
  const giant = (p) => p.type === 'gas' || p.type === 'icegiant';
  for (const sys of SYSTEMS) {
    sys.planets.slice(1).forEach((q, i) => {
      const p = sys.planets[i];
      const hills = (q.au - p.au) / (Math.cbrt((p.massE + q.massE) * EARTH_PER_SUN / (3 * sys.star.mass)) * (p.au + q.au) / 2);
      assert.ok(hills > (giant(p) || giant(q) ? 7 : 10) - 1e-6, `seed ${sys.seed} planet ${i + 2}: ${hills}`);
    });
  }
});

test('each star gets its number of planets, neighbouring small planets are alike, and food can be found', () => {
  let short = 0, pairs = 0, alike = 0;
  for (const sys of SYSTEMS) {
    const [least, most] = BY_STAR[sys.star.type].planets;
    if (sys.planets.length < least) short++;
    assert.ok(sys.planets.length <= most, `seed ${sys.seed}: ${sys.planets.length} planets`);
    sys.planets.slice(1).forEach((q, i) => {
      const p = sys.planets[i];
      if ([p, q].some((x) => x.type === 'gas' || x.type === 'icegiant')) return;
      pairs++; if (Math.abs(Math.log(q.radiusE / p.radiusE)) < Math.log(1.25)) alike++;
    });
  }
  assert.ok(short <= 1, `${short} systems short of planets`);
  assert.ok(alike / pairs > 0.45 && alike / pairs < 0.65, `alike ${alike / pairs}`);
  const food = share(SYSTEMS, (s) => s.planets.some((p) => TYPES[p.type].resources.includes('food')));
  assert.ok(food > 0.34, `food in ${food}`);   // was 0.37; pairs (stage 9) lowered the true share from 38.06 % to 37.16 %, and this seed list holds 35.9 %
});

test('how common each star is follows the real counts: red dwarfs by far the most, white stars rare', () => {
  const plain = SYSTEMS.filter((s) => !['WD', 'RG', 'NS', 'OB'].includes(s.star.type) && !s.companions.length);   // evolved stars and pairs are rolled apart (evolved.test.js, multi.test.js)
  const of = (t) => share(plain, (s) => s.star.type === t);
  assert.ok(of('M') > 0.72 && of('M') < 0.81, `M ${of('M')}`);
  assert.ok(of('K') > of('G') && of('G') > of('F') && of('F') > of('A'));
});

test('planet types follow the star: ice beyond the snow line, living worlds only in the habitable zone, lava only when hot', () => {
  const living = ['temperate', 'jungle', 'ocean', 'utopia'];
  for (const sys of SYSTEMS) {
    const z = zones(sys.star);
    for (const [i, p] of sys.planets.entries()) {
      if (living.includes(p.type)) assert.ok(p.au >= z.hzIn && p.au <= z.hzOut, `seed ${sys.seed}: ${p.type} at ${p.au}`);
      if ((p.type === 'ice' && sys.star.type !== 'WD') || p.type === 'icegiant') assert.ok(p.au >= z.snow, `seed ${sys.seed}: ${p.type} inside the snow line`);
      if (p.type === 'gas' && !(i === 0 && p.au < 0.3 * z.snow)) assert.ok(p.au >= z.snow, `seed ${sys.seed}: gas giant inside the snow line`);
      if (p.type === 'lava') assert.ok(equilibriumTemp(p.au, sys.star.lum) > 700, `seed ${sys.seed}: cool lava world`);
      if (p.type === 'utopia') assert.ok(['K', 'G', 'F'].includes(sys.star.type));
    }
  }
});

test('a giant that moved in orbits in days, and the belt is the first thing past the snow line', () => {
  for (const sys of SYSTEMS) {
    const z = zones(sys.star), [first] = sys.planets;
    if (first && first.type === 'gas' && first.au < z.snow) assert.ok(first.period / 86400 < 11, `seed ${sys.seed}: ${first.period / 86400} days`);
    if (sys.belt) for (const p of sys.planets) assert.ok(p.au < z.snow || p.a > sys.belt.outer, `seed ${sys.seed}: ${p.type} between the snow line and the belt`);
  }
});

test('gas giants are more common around heavier stars, most systems have a belt, and every planet type turns up (within 20,000 seeds)', () => {
  const giants = (t) => share(SYSTEMS.filter((s) => s.star.type === t), (s) => s.planets.some((p) => p.type === 'gas'));
  assert.ok(giants('M') < giants('G') && giants('G') < giants('F'), `${giants('M')} ${giants('G')} ${giants('F')}`);
  assert.ok(share(SYSTEMS, (s) => s.belt) > 0.7);
  // Utopia is rare (27 in 20,000), so the first 2000 seeds may hold none: keep drawing seeds, up to 20,000, until all have shown.
  const seen = new Set(SYSTEMS.flatMap((s) => s.planets.map((p) => p.type)));
  for (let seed = SEEDS.length + 1; seed <= 20000 && Object.keys(TYPES).some((t) => t !== 'asteroid' && !seen.has(t)); seed++) {
    for (const p of generateSystem(seed, C).planets) seen.add(p.type);
  }
  for (const t of Object.keys(TYPES).filter((t) => t !== 'asteroid')) assert.ok(seen.has(t), `no ${t} in 20,000 systems`);
});

test('moons stay where they can be held, outside the orbit rings, and never cross each other', () => {
  for (const sys of SYSTEMS) {
    for (const p of sys.planets) {
      const hill = p.a * Math.cbrt(p.massE * EARTH_PER_SUN / (3 * sys.star.mass));
      let edge = p.radius * C.ORBIT_RINGS.high;
      for (const m of p.moons) {
        assert.ok(m.a - m.radius > edge, `seed ${sys.seed} ${m.name}: too close in`);
        assert.ok(m.a < 0.5 * hill, `seed ${sys.seed} ${m.name}: the star would pull it away`);
        assert.ok(m.radius < p.radius);
        edge = m.a + m.radius;
      }
    }
  }
});

test('a planet locked to its star has no moons, and unlocked ones still do', () => {
  const planets = SYSTEMS.flatMap((s) => s.planets.map((p) => ({ p, locked: p.au < C.SPIN_LOCK_AU * Math.cbrt(s.star.mass) })));
  for (const { p, locked } of planets) if (locked) assert.equal(p.moons.length, 0, `${p.type} at ${p.au} AU`);
  assert.ok(planets.some(({ p, locked }) => !locked && p.moons.length > 0));
});

test('solid and ocean worlds: a large moon on 1 in 6 of those heavy enough, else tiny ones or none', () => {
  const solid = SYSTEMS.flatMap((s) => s.planets.filter((p) => p.au >= C.SPIN_LOCK_AU * Math.cbrt(s.star.mass)
    && !['gas', 'icegiant', 'utopia'].includes(p.type)));
  const large = (p) => p.moons.some((m) => m.radiusE > C.SOLID_MOONS.smallRadiusE[1]);
  const { rocky, icy } = C.SOLID_MOONS.largeMaxRadiusE, max = (p) => (p.type === 'ice' || p.type === 'ocean' ? icy : rocky);
  const heavy = solid.filter((p) => p.massE > C.SOLID_MOONS.largeMinPlanetMassE && p.radiusE <= max(p));
  assert.ok(Math.abs(share(heavy, large) - 1 / 6) < 0.03, `${share(heavy, large)} of ${heavy.length}`);
  for (const p of solid) {
    if (large(p)) {
      assert.ok(p.massE > C.SOLID_MOONS.largeMinPlanetMassE && p.radiusE <= max(p) && p.moons.length === 1);
      assert.ok(p.moons[0].massE > 0.0061, `${p.moons[0].massE}: under half our Moon`);
    } else assert.ok(p.moons.length <= 2);
  }
  const small = share(solid.filter((p) => !large(p)), (p) => p.moons.length > 0);
  assert.ok(small > 0.12 && small <= 0.23, `${small}`);
});

test("a giant's moons together weigh 1 to 2.5 ten-thousandths of it", () => {
  const giants = SYSTEMS.flatMap((s) => s.planets.filter((p) => ['gas', 'icegiant'].includes(p.type) && p.moons.length));
  assert.ok(giants.length > 100);
  for (const p of giants) {
    const share = p.moons.reduce((n, m) => n + m.massE, 0) / p.massE;
    assert.ok(share > 0.999e-4 && share < 2.501e-4, `${share}`);
  }
});

test('rings: every giant past the snow line, 1 in 4 bright, all moons outside them', () => {
  let ringed = 0, bright = 0;
  const outer = Math.max(...VIEW.RING_BANDS.map(([, r]) => r));
  for (const s of SYSTEMS) {
    const { snow } = zones(s.star);
    for (const p of s.planets) {
      const due = ['gas', 'icegiant'].includes(p.type) && p.au >= snow;
      assert.ok(due ? ['bright', 'faint'].includes(p.rings) : p.rings === null, `${p.type} at ${p.au}: ${p.rings}`);
      if (!due) continue;
      ringed++;
      if (p.rings === 'bright') bright++;
      for (const m of p.moons) assert.ok(m.a / p.radius > outer, `a moon at ${m.a / p.radius} planet radii`);
    }
  }
  assert.ok(ringed > 100 && bright / ringed > 0.2 && bright / ringed < 0.3, `${bright} of ${ringed}`);
});

test('planets stay on their orbit radius and come back after one period', () => {
  const sys = generateSystem(42283, C);
  for (const p of sys.planets) {
    for (const t of [0, 123.4, 5000, 77777]) { const q = planetAt(p, t); assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z) - p.a) < 1e-6 * p.a); }
    const q0 = planetAt(p, 10), q1 = planetAt(p, 10 + p.period);
    assert.ok(Math.hypot(q1.x - q0.x, q1.y - q0.y, q1.z - q0.z) < 1e-6 * p.a, 'returns after one period');
  }
});

test('orbit times follow Kepler: a year at 1 AU around the Sun, longer farther out', () => {
  const sys = generateSystem(42283, C), ps = sys.planets;
  for (const p of ps) assert.ok(Math.abs(p.period / YEAR_S - Math.sqrt(p.au ** 3 / sys.star.mass)) < 1e-9);
  for (let i = 1; i < ps.length; i++) assert.ok(ps[i].period > ps[i - 1].period);
});

test('bodies match their rail position at world time, a moon riding with its planet', () => {
  const sim = createSim(42283);
  run(sim, 2);
  const moon = sim.world.bodies.find((b) => b.kind === 'moon'), planet = sim.world.bodies[moon.parent];
  const q = planetAt(planet.def, sim.worldT), m = planetAt(moon.def, sim.worldT);
  assert.ok(Math.hypot(planet.x - q.x, planet.y - q.y, planet.z - q.z) < 1e-6);
  assert.ok(Math.hypot(moon.x - q.x - m.x, moon.y - q.y - m.y, moon.z - q.z - m.z) < 1e-6);
  assert.ok(Math.hypot(planet.x - planet.prev.x, planet.y - planet.prev.y, planet.z - planet.prev.z) > 0, 'moved during the last step');
});

test('the home spawn puts the ship near the home planet, between it and the star, facing it', () => {
  const sim = createSim(42283), s = sim.ship, p = sim.world.bodies[sim.world.home];
  assert.equal(p.type, 'temperate');
  const d = Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z), gap = Math.max(C.SPAWN_MIN, p.radius * C.SPAWN_RADII);
  assert.ok(Math.abs(d - gap) < gap * 0.01, `distance to planet ${d}`);
  assert.ok(Math.hypot(s.x, s.y, s.z) < Math.hypot(p.x, p.y, p.z), 'on the star side');
  const { fwd } = heading(s.yaw, s.pitch), ux = (p.x - s.x) / d, uy = (p.y - s.y) / d, uz = (p.z - s.z) / d;
  assert.ok(fwd.x * ux + fwd.y * uy + fwd.z * uz > 0.99, 'facing the planet');
  assert.equal(speedOf(sim), 0);
});

test('target cycling goes through every planet, moon and asteroid, then the star, then none, then wraps', () => {
  const sim = createSim(42283), n = sim.world.bodies.length - 1, seen = [];
  for (let i = 0; i < n + 3; i++) { cycleTarget(sim); seen.push(sim.target); }
  assert.deepEqual(seen, [...Array.from({ length: n }, (_, i) => i + 1), 0, null, 1]);
});

test('setTarget accepts real ids and clears on anything else', () => {
  const sim = createSim(1);
  setTarget(sim, 1); assert.equal(sim.target, 1);
  setTarget(sim, 999); assert.equal(sim.target, null);
  setTarget(sim, 0); assert.equal(sim.target, 0);
  setTarget(sim, null); assert.equal(sim.target, null);
  assert.equal(targetInfo(sim), null);
});

test('target info: range is to the surface, bearing is ~0 facing it and ~180 with it behind', () => {
  const sim = createSim(42283), p = sim.world.bodies[sim.world.home];
  setTarget(sim, p.id);
  let ti = targetInfo(sim);
  assert.ok(ti.bearing < 0.15, `bearing ${ti.bearing}`);
  const d = Math.hypot(p.x - sim.ship.x, p.y - sim.ship.y, p.z - sim.ship.z);
  assert.ok(Math.abs(ti.range - (d - p.radius)) < 1e-6);
  setTarget(sim, 0);   // the star is behind the spawn point
  ti = targetInfo(sim);
  assert.ok(ti.bearing > 2.9, `bearing ${ti.bearing}`);
  sim.ship.x = p.x; sim.ship.y = p.y; sim.ship.z = p.z; setTarget(sim, p.id);
  assert.equal(targetInfo(sim).range, 0, 'range never goes negative');
});

test('a gas giant\'s size follows its mass, as Jupiter and Saturn do', () => {
  const gas = SYSTEMS.flatMap((s) => s.planets).filter((p) => p.type === 'gas');
  const { spread } = C.GIANT_SIZE;
  const near = (massE, radiusE) => {
    const like = gas.filter((p) => Math.abs(p.massE / massE - 1) < 0.02);
    assert.ok(like.length > 0, `no giant near ${massE} Earth masses`);
    for (const p of like) assert.ok(Math.abs(p.radiusE / radiusE - 1) < spread + 0.04, `${p.massE} Earth masses, ${p.radiusE} radii`);
  };
  near(95.2, 9.14); near(317.8, 10.97);   // Saturn and Jupiter
  for (const p of gas) {
    const density = 5.51 * p.massE / p.radiusE ** 3;
    assert.ok(density > 0.4 && density < 5, `${density} g/cm^3`);
  }
});

// GOLDEN: pins what generator version 3 produces (moons: size, mass and orbit radius; rings). If this fails you changed the generator. Once saves exist that
// breaks them: bump GENERATOR_VERSION and keep the old generator, do not just update these numbers.
// Seed 1234 became a white dwarf when stage 7 added evolved stars (Commander's yes 2026-12-15): seed 10 stands in for it (an M star with a
// sub-Neptune); seed 30 is a white dwarf and 1238 a red giant.
test('generator v3 is frozen: known seeds give known systems', () => {
  const sig = (seed) => {
    const s = generateSystem(seed, C);
    return `${s.star.type}${s.belt ? ' belt' : ''} ${s.planets.map((p) => `${p.type}:${p.au.toFixed(3)}:${p.moons.length}[${p.moons.map((m) => `${m.radiusE.toPrecision(4)},${m.massE.toPrecision(4)},${m.a.toPrecision(6)}`).join(';')}]:${p.radiusE.toPrecision(4)}:${p.massE.toPrecision(4)}${p.rings ? `:${p.rings}` : ''}`).join(' ')}`;
  };
  assert.equal(GENERATOR_VERSION, 3);
  assert.equal(sig(42283), 'G belt barren:0.357:0[]:0.4561:0.05478 barren:0.454:0[]:0.6236:0.1743 barren:0.528:0[]:0.6472:0.1999 toxic:0.764:0[]:0.9101:0.7056 temperate:1.098:0[]:0.8585:0.5686 gas:4.908:4[0.2761,0.009467,10563.4;0.1626,0.001934,17808.6;0.1675,0.002114,30340.3;0.2630,0.008190,47362.2]:11.13:149.0:faint gas:11.056:5[0.4056,0.03002,9757.07;0.1681,0.002136,16732.7;0.1369,0.001154,25499.9;0.2356,0.005885,41789.6;0.3594,0.02089,68501.7]:10.64:455.3:faint icegiant:25.765:3[0.05453,0.00007297,4094.66;0.1710,0.002249,6993.97;0.07637,0.0002004,10295.2]:3.572:14.26:faint');
  assert.equal(sig(10), 'M belt subneptune:0.036:0[]:2.053:4.849 barren:0.059:0[]:1.114:1.493 temperate:0.153:0[]:0.8758:0.6121 barren:0.276:0[]:0.8601:0.5726 ice:0.705:0[]:0.9684:0.4087 ice:0.883:0[]:1.194:0.7654 icegiant:1.905:4[0.1868,0.002931,3682.77;0.1337,0.001077,6470.89;0.08531,0.0002794,11012.5;0.1135,0.0006585,15493.6]:4.296:20.63:faint icegiant:3.435:3[0.1421,0.001291,3449.46;0.1561,0.001710,5843.27;0.1015,0.0004710,10764.3]:3.674:15.09:faint ice:5.537:0[]:0.6124:0.1033');
  assert.equal(sig(30), 'WD ice:1.000:0[]:0.6870:0.1459 ice:5.000:1[0.05396,0.00007069,1316.24]:1.095:0.5914');
  assert.equal(sig(1238), 'RG belt lava:0.922:0[]:1.095:1.399 gas:16.200:4[0.3354,0.01699,8970.38;0.3233,0.01521,13573.0;0.2234,0.005016,22414.7;0.1967,0.003426,37012.3]:11.16:174.5:faint');
  assert.equal(sig(1), 'G belt barren:0.306:0[]:0.8275:0.4963 barren:0.423:0[]:0.7926:0.4231 barren:0.532:0[]:0.5892:0.1412 barren:0.725:0[]:0.6209:0.1714 toxic:0.970:1[0.2494,0.01397,4412.88]:0.9013:0.6808 desert:2.017:0[]:1.063:1.256 ice:5.890:0[]:0.9775:0.4203');
});

// A spot 8000 units short of body `id`, on the line from the star, aimed at it.
function facing(sim, id, gap) {
  const b = sim.world.bodies[id];
  const from = id === 0 ? { x: b.radius + gap, y: 0, z: 0 } : (() => { const k = 1 - (b.radius + gap) / Math.hypot(b.x, b.y, b.z); return { x: b.x * k, y: b.y * k, z: b.z * k }; })();
  const dx = b.x - from.x, dy = b.y - from.y, dz = b.z - from.z, L = Math.hypot(dx, dy, dz);
  return { ...from, yaw: Math.atan2(-dx, -dz), pitch: Math.asin(dy / L) };
}

// Fly the ship straight at body `id` and report the closest it ever got.
function rammingRun(id, inputPatch, seconds) {
  const sim = createSim(42283), b = sim.world.bodies[id];
  resetShip(sim, facing(sim, id, 3000));
  let closest = Infinity;
  for (let i = 0; i < Math.round(seconds / C.STEP); i++) {
    step(sim, { ...emptyInput(), ...inputPatch }, C.STEP);
    closest = Math.min(closest, Math.hypot(sim.ship.x - b.x, sim.ship.y - b.y, sim.ship.z - b.z) - b.radius);
  }
  return { sim, closest, body: b };
}
const HOME = createSim(42283).world.home;                                      // the Earth-like planet
const MOON = createSim(42283).world.bodies.find((b) => b.kind === 'moon').id;   // the first moon, round a gas giant
const GIANT = createSim(42283).world.bodies.find((b) => b.type === 'gas').id;

// How close the ship may get: the orbital floor, or the fixed margin for the star.
const stopHeight = (id) => floorRange(createSim(42283).world.bodies[id], C) ?? C.COLLIDE_MARGIN;

test('flying into a planet stops at the surface, never inside', () => {
  const { closest } = rammingRun(HOME, { thrust: 1 }, 3000 / C.MAX_SPEED + 15);
  assert.ok(closest >= stopHeight(HOME) - 1e-3, `closest approach ${closest}`);
  assert.ok(closest < stopHeight(HOME) + 50, 'it actually reached the surface');
});

test('cruising into a planet, a moon or the star does not tunnel through', () => {
  for (const id of [HOME, MOON, GIANT, 0]) {
    const { closest } = rammingRun(id, { cruise: true }, 20);
    assert.ok(closest >= stopHeight(id) - 1e-3 && closest < stopHeight(id) + 50, `body ${id}: closest ${closest}`);
  }
});

test('after hitting a body the ship has no speed left pointing into it', () => {
  const { sim, body } = rammingRun(GIANT, { thrust: 1 }, 3000 / C.MAX_SPEED + 15);
  const s = sim.ship, d = Math.hypot(s.x - body.x, s.y - body.y, s.z - body.z);
  const into = (s.vx * (body.x - s.x) + s.vy * (body.y - s.y) + s.vz * (body.z - s.z)) / d;
  assert.ok(into < C.MAX_SPEED * 0.01, `speed into the body ${into}`);
});

// ---- fly-to autopilot ----
const IDLE = emptyInput();
// Engage fly-to on body `id` and run until it reports arrival (or time runs out).
function flyTo(id, { pose, seconds = 400, seed = 42283 } = {}) {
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
  const b = targetInfo(sim).body, v = bodyVelocity(sim.world.bodies, b, sim.worldT), s = sim.ship;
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
  assert.ok(relSpeed(sim) < C.MAX_SPEED * 0.2, `relative speed ${relSpeed(sim)}`);
}

test('fly-to needs a target', () => {
  const sim = createSim(1);
  assert.equal(engageAutopilot(sim), false);
  assert.equal(sim.autopilot, null);
});

test('fly-to from the spawn arrives near the planet, never touches it, then holds station', () => {
  const { sim, closest, seconds } = flyTo(HOME);
  assert.ok(sim.autopilot.arrived, `not there after ${seconds}s`);
  assert.ok(closest >= stopGap(sim) - 3 * C.AP_ARRIVE, `closest ${closest}, gap ${stopGap(sim)}`);
  holdsStation(sim);
});

test('fly-to reaches a moon and keeps station while it circles its planet', () => {
  const { sim, seconds } = flyTo(MOON, { pose: facing(createSim(42283), MOON, 3000) });
  assert.ok(sim.autopilot.arrived, `not there after ${seconds}s`);
  holdsStation(sim);
});

test('fly-to the star stops well outside it', () => {
  const { sim, closest } = flyTo(0, { pose: facing(createSim(42283), 0, 20000) });
  assert.ok(sim.autopilot.arrived);
  assert.ok(closest >= stopGap(sim) - 3 * C.AP_ARRIVE && closest > 1000, `closest ${closest}`);
  holdsStation(sim, 30);
});

test('fly-to turns around first when the target is behind', () => {
  const sim0 = createSim(42283), p = sim0.world.bodies[HOME];
  const { sim, closest } = flyTo(HOME, { pose: { x: p.x, y: p.y + 3000, z: p.z, yaw: 0, pitch: 0 } });   // above the planet, facing -Z
  assert.ok(sim.autopilot.arrived);
  assert.ok(closest >= stopGap(sim) - 3 * C.AP_ARRIVE);
});

test('any manual flying input cancels fly-to, but boost and looking around do not', () => {
  for (const key of ['thrust', 'reverse', 'side', 'turn', 'pitch', 'cruise', 'steering']) {
    const sim = createSim(42283); setTarget(sim, HOME); engageAutopilot(sim);
    step(sim, { ...emptyInput(), [key]: key === 'side' || key === 'turn' || key === 'pitch' ? 1 : true }, C.STEP);
    assert.equal(sim.autopilot, null, `${key} should cancel`);
  }
  const sim = createSim(42283); setTarget(sim, HOME); engageAutopilot(sim);
  step(sim, { ...emptyInput(), boost: true }, C.STEP);
  assert.ok(sim.autopilot, 'boost alone keeps it running');
});

test('selecting another body keeps the order; stopping or resetting cancels it', () => {
  const make = () => { const s = createSim(42283); setTarget(s, HOME); engageAutopilot(s); return s; };
  let s = make(); cycleTarget(s); step(s, IDLE, C.STEP); assert.equal(s.autopilot.target, HOME);
  s = make(); setTarget(s, null); step(s, IDLE, C.STEP); assert.equal(s.autopilot.target, HOME);
  s = make(); stopShip(s); assert.equal(s.autopilot, null);
  s = make(); resetShip(s); assert.equal(s.autopilot, null);
});

test('fly-to is deterministic', () => {
  const a = flyTo(MOON, { seconds: 20 }).sim.ship, b = flyTo(MOON, { seconds: 20 }).sim.ship;
  assert.deepEqual(a, b);
});

test('fly-to from too close backs off to the stopping range', () => {
  const sim = createSim(42283), b = sim.world.bodies[HOME];
  setTarget(sim, HOME);
  resetShip(sim, { x: b.x + b.radius + 50, y: b.y, z: b.z, yaw: 0, pitch: 0 });
  engageAutopilot(sim);
  for (let i = 0; i < 60 * 30; i++) step(sim, IDLE, C.STEP);
  assert.ok(sim.autopilot.arrived);
  assert.ok(Math.abs(targetInfo(sim).range - stopGap(sim)) < 3 * C.AP_ARRIVE);
});

// ---- orbit ----
// Run orbit mode on body `id`, then watch a full circle and a bit. Everything is measured in the target's frame.
function orbitRun(id, { ring = 'medium', watch } = {}) {
  const sim = createSim(42283);
  if (id !== HOME) resetShip(sim, facing(sim, id, id === 0 ? 20000 : 3000));   // start nearby: cruise is for local trips
  setTarget(sim, id);
  assert.equal(engageOrbit(sim, ring), true);
  let t = 0;
  for (; t < 3000 && !sim.autopilot.arrived; t += C.STEP) step(sim, IDLE, C.STEP);
  assert.ok(sim.autopilot.arrived, `never reached orbit of ${id} ${ring}`);
  const b = targetInfo(sim).body, want = orbitRange(b, C, ring), speed = orbitSpeed(b, C, ring, sim.world.system.star.mass);
  for (let w = 0; w < 20; w += C.STEP) step(sim, IDLE, C.STEP);   // let the last of the approach die away
  let minR = Infinity, maxR = -Infinity, sweep = 0, last = null, minRel = Infinity, maxRel = 0;
  const seconds = watch ?? 1.2 * 2 * Math.PI * (b.radius + want) / speed;
  for (let w = 0; w < seconds; w += C.STEP) {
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
const near = (r, what) => {
  const tol = Math.max(40, r.want * 0.05);
  assert.ok(r.minR > r.want - tol && r.maxR < r.want + tol, `${what}: range ${r.minR}..${r.maxR}, wanted ${r.want}`);
  assert.ok(r.minRel > r.speed * 0.8 && r.maxRel < r.speed * 1.2, `${what}: speed ${r.minRel}..${r.maxRel}, wanted ${r.speed}`);
};

test('orbit needs a target', () => {
  const sim = createSim(1);
  assert.equal(engageOrbit(sim), false);
  assert.equal(sim.autopilot, null);
});

test('orbit circles a planet: steady range, steady speed, goes all the way round', () => {
  const r = orbitRun(HOME);
  near(r, 'home');
  assert.ok(Math.abs(r.sweep) > 2 * Math.PI, `swept ${r.sweep}`);
});

test('orbit works around a moon, which is itself circling a planet', () => {
  const r = orbitRun(MOON);
  near(r, 'moon');
  assert.ok(Math.abs(r.sweep) > 2 * Math.PI, `swept ${r.sweep}`);
});

test('orbit around the star stays well outside it', () => {
  const r = orbitRun(0, { watch: 300 });
  near(r, 'star');
  assert.ok(r.minR > 1000);
});

test('an orbit goes round the centre of the body, as steep as the way the ship came in', () => {
  for (const lat of [0.5, 1.2, Math.PI / 2]) {
    const sim = createSim(42283), b = sim.world.bodies[HOME], r = b.radius + 3000;
    resetShip(sim, { x: b.x - r * Math.cos(lat), y: b.y + r * Math.sin(lat), z: b.z, yaw: 0, pitch: 0 });
    setTarget(sim, HOME);
    engageOrbit(sim, 'medium');
    for (let t = 0; t < 3000 && !sim.autopilot.arrived; t += C.STEP) step(sim, IDLE, C.STEP);
    const want = orbitRange(b, C, 'medium'), seconds = 1.2 * 2 * Math.PI * (b.radius + want) / orbitSpeed(b, C, 'medium');
    const n = { ...sim.autopilot.plane };
    let low = Infinity, high = -Infinity, off = 0, range = 0;
    for (let t = 0; t < seconds; t += C.STEP) {
      step(sim, IDLE, C.STEP);
      const x = sim.ship.x - b.x, y = sim.ship.y - b.y, z = sim.ship.z - b.z, d = Math.hypot(x, y, z);
      low = Math.min(low, Math.asin(y / d)); high = Math.max(high, Math.asin(y / d));
      off = Math.max(off, Math.abs(x * n.x + y * n.y + z * n.z) / d);
      range = Math.max(range, Math.abs(d - b.radius - want));
    }
    assert.ok(off < 0.05, `from ${lat}: left its plane by ${off}`);
    assert.ok(range < Math.max(40, want * 0.05), `from ${lat}: range off by ${range}`);
    assert.ok(Math.abs(high - lat) < 0.1 && Math.abs(low + lat) < 0.1, `from ${lat}: latitudes ${low}..${high}`);
    const kept = { ...sim.autopilot.plane };
    engageOrbit(sim, 'high');
    for (let t = 0; t < 5; t += C.STEP) step(sim, IDLE, C.STEP);
    const now = sim.autopilot.plane;
    assert.ok(now.x * kept.x + now.y * kept.y + now.z * kept.z > 0.99, `from ${lat}: a new ring changed the plane`);
  }
});

test('low, medium and high rings all hold around a planet and a gas giant, without touching them', () => {
  for (const id of [HOME, GIANT]) {
    let faster = Infinity;
    for (const ring of ['low', 'medium', 'high']) {
      const r = orbitRun(id, { ring, watch: 100 });
      assert.ok(r.minR >= stopHeight(id) - 1e-3, `body ${id} ${ring}: came within ${r.minR}`);
      if (ring === 'low') assert.ok(Math.abs(targetInfo(r.sim).range - stopHeight(id)) < 0.1, `body ${id}: low orbit is ${targetInfo(r.sim).range} up`);
      near(r, `body ${id} ${ring}`);
      assert.ok(r.speed <= faster, 'higher rings are never faster');
      faster = r.speed;
    }
  }
});

test('ring speeds follow real gravity, sped up by one factor until the top speed', () => {
  const sim = createSim(42283), planet = sim.world.bodies[HOME];
  const r = planet.radius + orbitRange(planet, C, 'medium');
  const real = Math.sqrt(gm(planet.def.massE * EARTH_PER_SUN, C.UNITS_PER_AU) / r);
  assert.ok(Math.abs(orbitSpeed(planet, C, 'medium') / real - C.ORBIT_SPEEDUP) < 1e-9);
});

test('orbit is deterministic', () => {
  const a = orbitRun(HOME, { watch: 20 }).sim.ship, b = orbitRun(HOME, { watch: 20 }).sim.ship;
  assert.deepEqual(a, b);
});

test('manual input leaves orbit, and G or O switch between approach and orbit', () => {
  const sim = createSim(42283); setTarget(sim, HOME);
  engageOrbit(sim); assert.equal(sim.autopilot.mode, 'orbit');
  engageAutopilot(sim); assert.equal(sim.autopilot.mode, 'approach');
  engageOrbit(sim); assert.equal(sim.autopilot.mode, 'orbit');
  step(sim, { ...emptyInput(), thrust: 1 }, C.STEP);
  assert.equal(sim.autopilot, null);
});

const OUTER = Math.max(...createSim(42283).world.bodies.filter((b) => b.kind === 'planet').map((b) => b.id));

test('Align to turns the nose onto the body without moving a ship at rest', () => {
  const sim = createSim(42283);
  for (const b of sim.world.bodies) {
    resetShip(sim);
    sim.ship.yaw += Math.PI;   // start facing away
    const home = sim.world.bodies[sim.world.home];
    const beside = () => ({ x: sim.ship.x - home.x, y: sim.ship.y - home.y, z: sim.ship.z - home.z });   // at rest = moving with the home planet
    const at = beside();
    assert.equal(engageAlign(sim, b.id), true);
    for (let t = 0; t < 10; t += C.STEP) step(sim, emptyInput());
    assert.equal(sim.autopilot.arrived, true, `${b.name}: not locked on`);
    assert.ok(targetInfo(sim).bearing < 0.01, `${b.name}: bearing ${targetInfo(sim).bearing}`);
    const now = beside();
    assert.ok(Math.hypot(now.x - at.x, now.y - at.y, now.z - at.z) < 0.01, `${b.name}: the ship moved`);
    assert.ok(speedOf(sim) < 1e-6, `${b.name}: speed ${speedOf(sim)}`);
  }
});

test('Align to keeps the speed the ship already has, and sends it where the nose points', () => {
  const sim = createSim(42283);
  sim.ship.yaw += Math.PI;   // away from the home planet, so the cruise does not run into it
  run(sim, 3, { cruise: true });
  const speed = speedOf(sim);
  assert.ok(speed > C.MAX_SPEED);
  engageAlign(sim, OUTER);
  run(sim, 10);
  assert.ok(Math.abs(speedOf(sim) - speed) < 1e-6, `speed ${speedOf(sim)}, was ${speed}`);
  const f = heading(sim.ship.yaw, sim.ship.pitch).fwd, v = sim.ship, frame = bodyVelocity(sim.world.bodies, frameBody(sim), sim.worldT);
  assert.ok((f.x * (v.vx - frame.x) + f.y * (v.vy - frame.y) + f.z * (v.vz - frame.z)) / speed > 0.9999, 'drifting off the nose');   // both against the same body
  assert.ok(targetInfo(sim).bearing < 0.01);
});

test('Align to keeps tracking a moving body', () => {
  const sim = createSim(42283);
  const moon = sim.world.bodies.find((b) => b.kind === 'moon');
  engageAlign(sim, moon.id);
  run(sim, 5);
  const before = { x: moon.x, y: moon.y, z: moon.z };
  for (let t = 0; t < 60; t += C.STEP) { step(sim, emptyInput()); assert.ok(targetInfo(sim).bearing < 0.02); }
  assert.ok(Math.hypot(moon.x - before.x, moon.y - before.y, moon.z - before.z) > 1, 'the moon did not move');
});

test('Align to does nothing while travelling in warp', () => {
  const sim = createSim(42283);
  setTarget(sim, OUTER);
  engageWarp(sim);
  run(sim, 20);
  assert.equal(sim.warping, true);
  assert.equal(engageAlign(sim, sim.world.home), false);
  assert.equal(sim.target, OUTER);
  run(sim, 1);
  assert.equal(sim.warping, true);
});

test('Align to needs a target, and manual input breaks it off', () => {
  const sim = createSim(42283);
  assert.equal(engageAlign(sim), false);
  sim.ship.yaw += Math.PI;
  engageAlign(sim, sim.world.home);
  step(sim, { ...emptyInput(), thrust: 1 });
  assert.equal(sim.autopilot, null);
});

test('speed is shown in km/s', async () => {
  const { fmtSpeed } = await import('../core/science.js');
  assert.equal(fmtSpeed(C.MAX_SPEED, C.UNITS_PER_AU), '200 km/s');
  assert.equal(fmtSpeed(C.CRUISE_SPEED, C.UNITS_PER_AU), '29,920 km/s');
  assert.equal(fmtSpeed(0.1, C.UNITS_PER_AU), '6.0 km/s');
  assert.equal(fmtSpeed(0, C.UNITS_PER_AU), '0 km/s');
});

// ---- moving with the nearest sphere of influence ----
const gapTo = (sim, b) => Math.hypot(sim.ship.x - b.x, sim.ship.y - b.y, sim.ship.z - b.z);

test('Earth gets its textbook sphere of influence, about 924,000 km', async () => {
  const { sphereOfInfluence, AU_KM } = await import('../core/science.js');
  assert.ok(Math.abs(sphereOfInfluence(AU_KM, 1, 332946) - 924000) < 3000);
});

test('near a planet or moon the ship moves with it: at rest it keeps its distance', () => {
  const sim = createSim(42283), home = sim.world.bodies[sim.world.home];
  stopShip(sim);
  const gap = gapTo(sim, home);
  for (let t = 0; t < 120; t += C.STEP) step(sim, emptyInput());
  assert.ok(Math.abs(gapTo(sim, home) - gap) < 0.01, `${gap} became ${gapTo(sim, home)}`);
  assert.ok(speedOf(sim) < 0.01, `speed ${speedOf(sim)}`);
});

test('near a planet, W tops out at exactly MAX_SPEED relative to it, and X reads zero', () => {
  const sim = createSim(42283);
  assert.equal(frameBody(sim).id, sim.world.home);
  sim.ship.yaw += Math.PI / 2;
  for (let t = 0; t < 10; t += C.STEP) step(sim, { ...emptyInput(), thrust: 1 });
  assert.ok(Math.abs(speedOf(sim) - C.MAX_SPEED) < 1e-3, `speed ${speedOf(sim)}`);
  assert.ok(Math.abs(starSpeed(sim) - C.MAX_SPEED) > 0.05, 'the star sees the planet motion as well');
  stopShip(sim);
  assert.ok(speedOf(sim) < 1e-9);
});

test('far from every planet the star is the reference', () => {
  const sim = fresh(1);
  assert.equal(frameBody(sim), null);
  assert.equal(starSpeed(sim), speedOf(sim));
});

test('crossing out of a sphere of influence never jolts the ship', () => {
  const sim = createSim(42283, NO_COLLIDE);
  let last = null, seen = new Set();
  sim.ship.yaw += Math.PI;
  for (let t = 0; t < 120; t += C.STEP) {
    step(sim, { ...emptyInput(), cruise: true });
    const v = [sim.ship.vx, sim.ship.vy, sim.ship.vz];
    if (last) assert.ok(Math.hypot(v[0] - last[0], v[1] - last[1], v[2] - last[2]) < 10, `jolt at ${t}`);
    last = v; seen.add(frameBody(sim)?.id ?? null);
  }
  assert.ok(seen.has(sim.world.home) && seen.has(null), 'left the planet for open space');
});

test('a ship at rest beside any planet or moon reads zero, and is carried, not flying', () => {
  for (const b of createSim(42283).world.bodies.filter((x) => x.def)) {
    const sim = createSim(42283, NO_COLLIDE);
    resetShip(sim, { x: b.x + b.radius * 2, y: b.y, z: b.z });
    const from = { ...sim.ship };
    for (let t = 0; t < 5; t += C.STEP) step(sim, emptyInput());
    assert.ok(speedOf(sim) < 1e-6, `${b.name}: ${speedOf(sim)}`);
    const own = Math.hypot(sim.ship.x - from.x - sim.carried.x, sim.ship.y - from.y - sim.carried.y, sim.ship.z - from.z - sim.carried.z);
    assert.ok(own < 0.01, `${b.name}: own motion ${own}`);
  }
});

test('Align to never speeds the ship up when a sphere of influence sweeps over it', () => {
  const sim = createSim(42283, NO_COLLIDE), home = sim.world.bodies[sim.world.home];
  resetShip(sim, { x: 0, y: 0, z: 0 });
  engageAlign(sim, home.id);
  step(sim, emptyInput());
  Object.assign(sim.ship, { x: home.x + home.radius * 3, y: home.y, z: home.z });   // the sphere arrives
  for (let t = 0; t < 1; t += C.STEP) step(sim, emptyInput());
  assert.ok(speedOf(sim) < 1e-6, `speed ${speedOf(sim)}`);
});

test('a new game starts inside the home sphere of influence, whatever the seed', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const sim = createSim(seed);
    if (sim.world.home === 0) continue;   // a blue giant with no planet: see the test below
    assert.equal(frameBody(sim)?.id, sim.world.home, `seed ${seed}`);
  }
});

test('a new game starts in low orbit of the home planet and stays there', () => {
  for (const seed of [1, 49, 74, 42283]) {
    const sim = createSim(seed), home = sim.world.bodies[sim.world.home];
    newGame(sim);
    const want = home.radius + orbitRange(home, C, 'low'), speed = orbitSpeed(home, C, 'low', sim.world.system.star.mass);
    const from = { x: sim.ship.x - home.x, z: sim.ship.z - home.z };
    assert.ok(Math.abs(gapTo(sim, home) - want) < 0.01 && Math.abs(speedOf(sim) - speed) < speed * 0.01, `seed ${seed}: start`);
    for (let t = 0; t < 60; t += C.STEP) {
      step(sim, emptyInput());
      assert.ok(Math.abs(gapTo(sim, home) - want) < Math.max(1, want * 0.01), `seed ${seed}: left the ring, ${gapTo(sim, home)} of ${want}`);
    }
    assert.ok(Math.abs(speedOf(sim) - speed) < speed * 0.1, `seed ${seed}: speed ${speedOf(sim)} of ${speed}`);
    assert.ok(Math.hypot(sim.ship.x - home.x - from.x, sim.ship.z - home.z - from.z) > speed * 20, `seed ${seed}: did not move round`);
  }
});

test('flying input takes over from the starting orbit, and a new game puts the ship back in it', () => {
  const sim = createSim(42283);
  newGame(sim);
  step(sim, { ...emptyInput(), thrust: 1 });
  assert.equal(sim.autopilot, null);
  newGame(sim);
  assert.equal(sim.autopilot.mode, 'orbit');
});
