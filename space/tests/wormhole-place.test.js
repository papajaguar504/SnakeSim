// Wormholes in a system (docs/vault/Generation-Rules.md, Wormholes; Commander 2026-12-14, built 2026-12-16): where they sit, that they are
// bodies the ship can target and fly to, how they are listed and offered in the menu, and the galaxy start system. Fixed seeds only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../core/config.js';
import { generateGalaxy, systemOf } from '../core/galaxy.js';
import { wormholeLinks, placeWormholes, loadSystem } from '../core/wormholes.js';
import { createWorld, advanceBodies } from '../core/world.js';
import { createSim, setTarget, engageAutopilot, engageOrbit, engageWarp, step, resetShip, emptyInput, frameBody, targetInfo, cycleTarget } from '../core/sim.js';
import { bodyDetails } from '../core/science.js';
import { menuItems } from '../ui/menu.js';
import { rowText } from '../ui/list.js';
import { createHud } from '../ui/hud.js';

const GALAXY = generateGalaxy(), LINKS = wormholeLinks(GALAXY), U = C.UNITS_PER_AU;
const outerAu = (sys) => (sys.planets.length ? Math.max(sys.planets.at(-1).au, sys.belt ? sys.belt.outer / U : 0) : sys.star.mass * C.WORMHOLES.noPlanetAuPerSun);
const sample = Array.from({ length: 300 }, (_, i) => i * 26);   // spread over the galaxy, Genesis's slot among others

test('each system gets one wormhole per link, past the outermost planet or belt by 0.25 to 1.0 AU, at least 45 degrees off the plane', () => {
  for (const i of sample) {
    const sys = systemOf(GALAXY, i), ws = placeWormholes(sys, i, GALAXY, LINKS), out = outerAu(sys);
    assert.equal(ws.length, LINKS.links[i].length);
    ws.forEach((w, k) => {
      const r = Math.hypot(w.x, w.y, w.z) / U, elev = Math.abs(Math.asin(w.y / (r * U))) * 180 / Math.PI;
      assert.equal(w.to, LINKS.links[i][k]);
      assert.equal(w.toName, GALAXY.systems[w.to].name);
      assert.ok(r >= out + C.WORMHOLES.pastAu[0] - 1e-9 && r <= out + C.WORMHOLES.pastAu[1] + 1e-9, `system ${i}: ${r} AU, outer edge ${out}`);
      assert.ok(elev >= 45 - 1e-9 && elev <= 90 + 1e-9, `system ${i}: ${elev} degrees`);
    });
  }
});

test('a system with no planet starts the distance at 1 AU for each Sun of star mass', () => {
  const empty = GALAXY.systems.map((_, i) => i).find((i) => !systemOf(GALAXY, i).planets.length);
  assert.notEqual(empty, undefined, 'a galaxy this size has a blue giant with no planet');
  const sys = systemOf(GALAXY, empty);
  for (const w of placeWormholes(sys, empty, GALAXY, LINKS)) {
    const r = Math.hypot(w.x, w.y, w.z) / U;
    assert.ok(r >= sys.star.mass + 0.25 && r <= sys.star.mass + 1.0, `${r} AU round ${sys.star.mass} Suns`);
  }
});

test('placement is deterministic and the wormholes are spread round the star', () => {
  const sys = systemOf(GALAXY, 315);
  assert.deepEqual(placeWormholes(sys, 315, GALAXY, LINKS), placeWormholes(sys, 315, GALAXY, LINKS));
  const az = placeWormholes(sys, 315, GALAXY, LINKS).map((w) => Math.atan2(w.z, w.x));
  assert.equal(new Set(az.map((a) => a.toFixed(3))).size, az.length);
});

test('in the world a wormhole is a fixed body with no orbit, added after everything else so no id moves', () => {
  const open = loadSystem(GALAXY, LINKS, 315), before = createWorld(open.seed, C, open.record), after = createWorld(open.seed, C, open.record, open.wormholes);
  assert.equal(after.bodies.length, before.bodies.length + open.wormholes.length);
  before.bodies.forEach((b, i) => assert.equal(after.bodies[i].name, b.name));
  const ws = after.bodies.filter((b) => b.kind === 'wormhole');
  assert.equal(ws.length, open.wormholes.length);
  assert.ok(ws.every((b, i) => b.id === before.bodies.length + i && !b.def && b.name === `Wormhole to ${open.wormholes[i].toName}` && b.radius > 0));
  const at = ws.map((b) => [b.x, b.y, b.z]);
  advanceBodies(after, 123456);
  assert.deepEqual(ws.map((b) => [b.x, b.y, b.z]), at, 'stationary: they do not orbit');
  assert.equal(after.home, before.home);
});

test('a wormhole has no sphere of influence, can be targeted, and is flown to and stopped at, never circled', () => {
  const open = loadSystem(GALAXY, LINKS, 315), sim = createSim(open.seed, C, open.record, open.wormholes), w = sim.world.bodies.find((b) => b.kind === 'wormhole');
  resetShip(sim, { x: w.x + 4000, y: w.y, z: w.z, yaw: 0, pitch: 0 });
  assert.equal(frameBody(sim), null, 'the star is the reference out here');
  setTarget(sim, w.id);
  assert.equal(sim.target, w.id);
  assert.equal(engageOrbit(sim), false, 'no orbit round a wormhole');
  assert.equal(engageAutopilot(sim), true);
  for (let t = 0; t < 300 && !sim.autopilot.arrived; t += C.STEP) step(sim, emptyInput(), C.STEP);
  assert.ok(sim.autopilot.arrived);
  const range = targetInfo(sim).range;
  assert.ok(range > 0.8 * w.radius * 0.5 && range < 2 * w.radius, `stopped ${range} units away, installation radius ${w.radius}`);
  assert.ok(Number.isFinite(sim.ship.x));
});

test('Warp to a wormhole starts a warp, and T cycles through wormholes too', () => {
  const open = loadSystem(GALAXY, LINKS, 315), sim = createSim(open.seed, C, open.record, open.wormholes);
  const seen = new Set();
  for (let i = 0; i < sim.world.bodies.length + 1; i++) { cycleTarget(sim); seen.add(sim.target); }
  for (const b of sim.world.bodies) assert.ok(seen.has(b.id), b.name);
  setTarget(sim, sim.world.bodies.find((b) => b.kind === 'wormhole').id);
  assert.equal(engageWarp(sim), true);
});

test('the menu offers Warp to, Fly to, Jump to and Details on a wormhole, plus Cancel while flying, and no Orbit or Align', () => {
  const open = loadSystem(GALAXY, LINKS, 315), w = createWorld(open.seed, C, open.record, open.wormholes).bodies.find((b) => b.kind === 'wormhole');
  assert.deepEqual(menuItems(w, false).map((i) => i.action), ['warp', 'fly', 'jump', 'details']);
  assert.deepEqual(menuItems(w, true).map((i) => i.action), ['warp', 'fly', 'jump', 'details', 'cancel']);
  assert.deepEqual(menuItems(w, false, C, true).map((i) => i.action), ['details']);
});

test('the list shows "Wormhole to S-nnnn" and the HUD and Details handle a wormhole', () => {
  const open = loadSystem(GALAXY, LINKS, 315), sim = createSim(open.seed, C, open.record, open.wormholes), w = sim.world.bodies.find((b) => b.kind === 'wormhole');
  const row = rowText(w, sim.world, sim.ship, U);
  assert.match(row, /^Wormhole to S-\d{4}\s+Wormhole\s/);
  const banner = { textContent: '', className: '', offsetWidth: 0 }, el = { innerHTML: '' };
  createHud(el, banner).update(sim, emptyInput());
  assert.match(el.innerHTML, /^System: S-\d{4}<br>/);
  const rows = bodyDetails(w, sim.world, C);
  assert.equal(rows[0][1], 'Wormhole');
  assert.equal(rows[1][1], w.wormhole.toName);
});

test('the Genesis link is named Genesis in the list', () => {
  const g = GALAXY.systems.findIndex((s) => s.genesis), from = LINKS.links[g][0];
  const open = loadSystem(GALAXY, LINKS, from), sim = createSim(open.seed, C, open.record, open.wormholes);
  assert.ok(sim.world.bodies.some((b) => b.name === 'Wormhole to Genesis'));
});

test('the start system is a galaxy system with a single Sun-like star, a living home planet and at least 2 wormholes', () => {
  const open = loadSystem(GALAXY, LINKS, C.START_SYSTEM), sim = createSim(open.seed, C, open.record, open.wormholes);
  assert.equal(open.seed, GALAXY.systems[C.START_SYSTEM].seed);
  assert.equal(sim.world.system.star.type, 'G');
  assert.equal(sim.world.system.companions.length, 0);
  assert.ok(['utopia', 'temperate', 'jungle', 'ocean'].includes(sim.world.bodies[sim.world.home].type));
  assert.ok(open.wormholes.length >= 2);
  assert.equal(C.HOME_SEED, 42283, 'the old home system is still there for ?seed= and the tests');
});

test('Genesis loads with its own record, not an ordinary system built from its seed', () => {
  const g = GALAXY.systems.findIndex((s) => s.genesis), open = loadSystem(GALAXY, LINKS, g), sim = createSim(open.seed, C, open.record, open.wormholes);
  assert.equal(sim.world.system.name, 'Genesis');
  assert.equal(sim.world.bodies.filter((b) => b.type === 'utopia').length, 3);
  assert.match(createHudText(sim), /^System: Genesis<br>/);
});
function createHudText(sim) { const el = { innerHTML: '' }; createHud(el, { textContent: '', className: '', offsetWidth: 0 }).update(sim, emptyInput()); return el.innerHTML; }

test('the system map leaves wormholes out and never draws a dot of NaN size', async () => {
  const { visibleBodies, dotRadius } = await import('../ui/map.js');
  const open = loadSystem(GALAXY, LINKS, 315), world = createWorld(open.seed, C, open.record, open.wormholes);
  assert.ok(visibleBodies(world.bodies, { scale: 1e-6 }).every((b) => b.kind !== 'wormhole'));
  assert.ok(Number.isFinite(dotRadius(world.bodies.find((b) => b.kind === 'wormhole'), 1e-6)));
});

test('the ship cannot be flown into a wormhole: it is pushed out of the lit area', () => {
  const open = loadSystem(GALAXY, LINKS, 315), sim = createSim(open.seed, C, open.record, open.wormholes), w = sim.world.bodies.find((b) => b.kind === 'wormhole');
  resetShip(sim, { x: w.x + w.radius * 0.2, y: w.y, z: w.z, yaw: 0, pitch: 0 });
  step(sim, emptyInput(), C.STEP);
  assert.ok(Math.hypot(sim.ship.x - w.x, sim.ship.y - w.y, sim.ship.z - w.z) >= w.radius);
});
