// The jump through a wormhole (docs/vault/Generation-Rules.md, Jump; Commander 2026-12-16): engaging it, cancelling it, the transition, the
// arrival in the next system, and the overlay's timing. Fixed seeds; times are ship seconds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C, VIEW } from '../core/config.js';
import { generateGalaxy } from '../core/galaxy.js';
import { wormholeLinks, loadSystem } from '../core/wormholes.js';
import { createSim, engageAutopilot, engageOrbit, setTarget, engageJump, finishJump, engageWarp, step, resetShip, emptyInput, newGame, heading } from '../core/sim.js';
import { menuItems } from '../ui/menu.js';
import { jumpLook } from '../ui/jumpfx.js';

const GALAXY = generateGalaxy(), LINKS = wormholeLinks(GALAXY), IDLE = emptyInput();
const open = (i) => loadSystem(GALAXY, LINKS, i);
const simAt = (i) => { const o = open(i); return createSim(o.seed, C, o.record, o.wormholes, o.index); };
const wormholeOf = (sim, k = 0) => sim.world.bodies.filter((b) => b.kind === 'wormhole')[k];
const facing = (sim, p) => { const f = heading(sim.ship.yaw, sim.ship.pitch).fwd, dx = p.x - sim.ship.x, dy = p.y - sim.ship.y, dz = p.z - sim.ship.z, d = Math.hypot(dx, dy, dz); return (f.x * dx + f.y * dy + f.z * dz) / d; };
// The ship a few radii short of the wormhole on the star's side, facing it: close enough to fly, not warp (the real warp takes minutes)
function nearWormhole(sim, k = 0, radii = 8) {
  const w = wormholeOf(sim, k), d = Math.hypot(w.x, w.y, w.z), f = 1 - radii * w.radius / d;
  resetShip(sim, { x: w.x * f, y: w.y * f, z: w.z * f, yaw: Math.atan2(-w.x, -w.z), pitch: Math.asin(w.y / d) });
  setTarget(sim, w.id);
  return w;
}
const until = (sim, test, max = 60 * 600) => { for (let n = 0; n < max && !test(); n++) step(sim, IDLE); return test(); };
const transition = (sim) => until(sim, () => sim.jump?.phase === 'transition');

test('Jump to works on a wormhole only, and not while a jump or warp is on', () => {
  const sim = simAt(315);
  setTarget(sim, 0);
  assert.equal(engageJump(sim), false, 'the star');
  setTarget(sim, null);
  assert.equal(engageJump(sim), false, 'nothing selected');
  nearWormhole(sim);
  assert.equal(engageJump(sim), true);
  assert.deepEqual(sim.jump, { to: wormholeOf(sim).wormhole.to, toName: wormholeOf(sim).wormhole.toName, id: wormholeOf(sim).id, phase: 'travel', t: 0 });
  assert.equal(engageJump(sim), false, 'already jumping');
});

test('the menu says "Jump to S-nnnn" on a wormhole, and offers only Details while jumping', () => {
  const sim = simAt(315), w = wormholeOf(sim);
  assert.ok(menuItems(w, false).some((i) => i.action === 'jump' && i.label === `Jump to ${w.wormhole.toName}`));
  assert.ok(!menuItems(sim.world.bodies[0], false).some((i) => i.action === 'jump'), 'the star has no Jump to');
  nearWormhole(sim); engageJump(sim);
  assert.deepEqual(menuItems(w, true, C, !!sim.jump).map((i) => i.action), ['details']);
});

test('taking the controls, or the Home key, before arrival cancels the jump', () => {
  const sim = simAt(315);
  nearWormhole(sim); engageJump(sim);
  for (let n = 0; n < 30; n++) step(sim, IDLE);
  assert.equal(sim.jump.phase, 'travel');
  step(sim, { ...IDLE, thrust: 1 });
  assert.equal(sim.jump, null);
  assert.equal(sim.autopilot, null);
  nearWormhole(sim); engageJump(sim);
  newGame(sim);
  assert.equal(sim.jump, null);
});

test('the transition holds the ship still, kills the controls and ignores Home', () => {
  const sim = simAt(315);
  nearWormhole(sim); engageJump(sim);
  assert.ok(transition(sim), 'the ship arrives');
  assert.equal(sim.autopilot, null);
  const at = { ...sim.ship };
  for (let n = 0; n < 120; n++) step(sim, { ...IDLE, thrust: 1, turn: 1, cruise: true, boost: true });
  for (const k of ['x', 'y', 'z', 'yaw', 'pitch']) assert.equal(sim.ship[k], at[k], k);
  assert.equal(Math.hypot(sim.ship.vx, sim.ship.vy, sim.ship.vz), 0);
  newGame(sim);
  assert.equal(sim.jump.phase, 'transition', 'Home does nothing');
  assert.equal(sim.ship.x, at.x);
});

test('the transition never ends before 5 seconds, nor before the next system is loaded', () => {
  const sim = simAt(315), loaded = open(sim.jump?.to ?? wormholeOf(sim).wormhole.to);
  nearWormhole(sim); engageJump(sim);
  assert.equal(finishJump(sim, loaded), false, 'still travelling');
  assert.ok(transition(sim));
  const seed = sim.seed;
  assert.equal(finishJump(sim, loaded), false, 'no time has passed');
  while (sim.jump.t < C.JUMP.minSeconds - 0.02) step(sim, IDLE);
  assert.equal(finishJump(sim, loaded), false, 'just under 5 s');
  assert.equal(sim.seed, seed);
  while (sim.jump.t < C.JUMP.minSeconds) step(sim, IDLE);
  assert.equal(finishJump(sim, null), false, 'time is up but nothing is loaded');
  assert.equal(finishJump(sim, open(0).index === loaded.index ? open(1) : open(0)), false, 'the wrong system');
  assert.ok(sim.jump);
  for (let n = 0; n < 600; n++) step(sim, IDLE);   // waiting longer changes nothing
  assert.equal(sim.jump.phase, 'transition');
  assert.equal(finishJump(sim, loaded), true);
});

test('arrival: the new world, clock at 0, nothing selected, at rest outside the partner wormhole on the star side, facing the star', () => {
  const sim = simAt(315), from = 315, w0 = nearWormhole(sim), to = w0.wormhole.to, loaded = open(to);
  engageJump(sim); transition(sim);
  while (sim.jump.t < C.JUMP.minSeconds) step(sim, IDLE);
  const version = sim.worldVersion;
  assert.equal(finishJump(sim, loaded), true);
  assert.equal(sim.seed, loaded.seed); assert.equal(sim.index, to);
  assert.equal(sim.world.system, loaded.record);
  assert.equal(sim.worldVersion, version + 1);
  assert.equal(sim.worldT, 0); assert.equal(sim.target, null); assert.equal(sim.autopilot, null); assert.equal(sim.warping, false); assert.equal(sim.jump, null);
  const partner = sim.world.bodies.find((b) => b.kind === 'wormhole' && b.wormhole.to === from), s = sim.ship;
  assert.ok(partner, 'the partner leads back');
  assert.equal(partner.wormhole.key, w0.wormhole.key);
  const gap = Math.hypot(partner.x - s.x, partner.y - s.y, partner.z - s.z);
  assert.ok(Math.abs(gap - C.JUMP.arriveRadii * partner.radius) < 1e-6 * partner.radius, `${gap / partner.radius} radii`);
  assert.ok(gap > partner.radius, 'outside the lit area');
  assert.ok(Math.hypot(s.x, s.y, s.z) < Math.hypot(partner.x, partner.y, partner.z), 'on the star side');
  assert.ok(facing(sim, { x: 0, y: 0, z: 0 }) > 0.999999, 'facing the star');
  assert.equal(Math.hypot(s.vx, s.vy, s.vz), 0);
});

test('a round trip returns to the first system, at its wormhole', () => {
  const sim = simAt(315), world = sim.world.system;
  const jump = () => { const w = wormholeOf(sim); const to = w.wormhole.to; nearWormhole(sim); engageJump(sim); transition(sim); while (sim.jump.t < C.JUMP.minSeconds) step(sim, IDLE); return finishJump(sim, open(to)); };
  const first = wormholeOf(sim).wormhole;
  assert.ok(jump());
  assert.notEqual(sim.index, 315);
  const back = sim.world.bodies.filter((b) => b.kind === 'wormhole').findIndex((b) => b.wormhole.to === 315);
  assert.ok(until(sim, () => true) && back >= 0);
  nearWormhole(sim, back); engageJump(sim); transition(sim); while (sim.jump.t < C.JUMP.minSeconds) step(sim, IDLE);
  assert.ok(finishJump(sim, open(315)));
  assert.equal(sim.index, 315);
  assert.deepEqual(sim.world.system.star, world.star);
  const arrival = sim.world.bodies.find((b) => b.kind === 'wormhole' && b.wormhole.to === first.to);
  assert.ok(arrival);
  assert.ok(Math.abs(Math.hypot(arrival.x - sim.ship.x, arrival.y - sim.ship.y, arrival.z - sim.ship.z) - C.JUMP.arriveRadii * arrival.radius) < 1e-6 * arrival.radius);
});

test('the Genesis link loads the real Genesis record', () => {
  const g = GALAXY.systems.find((e) => e.genesis).index, neighbour = LINKS.links[g][0];
  const sim = simAt(neighbour), k = sim.world.bodies.filter((b) => b.kind === 'wormhole').findIndex((b) => b.wormhole.to === g);
  nearWormhole(sim, k); engageJump(sim); transition(sim); while (sim.jump.t < C.JUMP.minSeconds) step(sim, IDLE);
  assert.ok(finishJump(sim, open(g)));
  assert.equal(sim.index, g);
  assert.equal(sim.world.system.star.name, open(g).record.star.name);
  assert.equal(sim.world.system.planets.filter((p) => p.type === 'utopia').length, 3);
});

test('a warp to a wormhole nearly straight overhead completes', () => {
  const sim = simAt(315);
  const w = wormholeOf(sim);
  // The ship almost directly under (or over) the wormhole: the angle to it is past the nose's 83 degree limit, so the autopilot cannot face it
  resetShip(sim, { x: w.x + 1e5, y: w.y * 0.3, z: w.z, yaw: 0, pitch: 0 });
  setTarget(sim, w.id);
  const up = Math.atan2(Math.abs(w.y - sim.ship.y), 1e5);
  assert.ok(up > C.MAX_PITCH + 0.05, `${up} rad is past the limit`);
  assert.equal(engageWarp(sim), true);
  const start = Math.hypot(w.x - sim.ship.x, w.y - sim.ship.y, w.z - sim.ship.z);
  assert.ok(until(sim, () => sim.autopilot?.arrived, 60 * 400), 'it arrives within 400 s');
  assert.ok(Math.hypot(w.x - sim.ship.x, w.y - sim.ship.y, w.z - sim.ship.z) < start);
});

test('the overlay: a flash at each end, the streaks speeding up, and white held once the least time is up', () => {
  const V = VIEW.JUMP, m = C.JUMP.minSeconds;
  assert.equal(jumpLook(0, m).flash, 1);
  assert.ok(jumpLook(m / 2, m).flash < 0.01, 'clear in the middle');
  assert.equal(jumpLook(m, m).flash, 1);
  assert.equal(jumpLook(m + 30, m).flash, 1, 'still white while waiting for the system');
  assert.equal(jumpLook(0, m).progress, 0); assert.equal(jumpLook(m, m).progress, 1); assert.equal(jumpLook(m + 9, m).progress, 1);
  assert.ok(jumpLook(0.1, m).speed < jumpLook(V.rampSeconds, m).speed); assert.equal(jumpLook(V.rampSeconds, m).speed, 1);
});

test('another order while the ship is still flying to the wormhole ends the jump instead of hijacking it', () => {
  for (const order of [engageAutopilot, engageOrbit]) {
    const sim = simAt(315);
    nearWormhole(sim); engageJump(sim);
    for (let n = 0; n < 30; n++) step(sim, IDLE);
    setTarget(sim, 0); order(sim);
    step(sim, IDLE);
    assert.equal(sim.jump, null);
  }
});
