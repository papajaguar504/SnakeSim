// Warp: line up, charge, travel, drop out and hold station.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, step, setTarget, engageWarp, targetInfo, emptyInput, speedOf, engageAutopilot, engageOrbit } from '../core/sim.js';
import { stopRange, orbitRange, warpSeconds } from '../core/autopilot.js';

const HOME = createSim(481).world.home;
const OUTER = Math.max(...createSim(481).world.bodies.filter((b) => b.kind === 'planet').map((b) => b.id));
function start(id, seed = 481) {
  const sim = createSim(seed);
  setTarget(sim, id);
  assert.equal(engageWarp(sim), true);
  return sim;
}
const run = (sim, seconds, input = emptyInput()) => { for (let t = 0; t < seconds; t += sim.cfg.STEP) step(sim, input, sim.cfg.STEP); };
function arrive(sim) {
  let t = 0, top = 0;
  for (; t < 400 && !(sim.autopilot && sim.autopilot.arrived); t += sim.cfg.STEP) { step(sim, emptyInput(), sim.cfg.STEP); top = Math.max(top, speedOf(sim)); }
  return { t, top };
}
function checkThere(sim) {
  const i = targetInfo(sim);
  assert.ok(sim.autopilot.arrived, `not there: ${i.range} from ${i.body.name}`);
  assert.ok(Math.abs(i.range - stopRange(i.body, sim.cfg)) < 3 * sim.cfg.AP_ARRIVE, `range ${i.range}`);
}

test('warp reaches the outermost planet, 14 AU away, in one to two minutes and holds station there', () => {
  const sim = start(OUTER);
  assert.equal(sim.autopilot.mode, 'warp');
  const { t, top } = arrive(sim);
  assert.ok(t > 50 && t < 120, `took ${t.toFixed(0)} s`);
  assert.ok(top > sim.cfg.CRUISE_SPEED * 1000, `top speed ${top}`);
  checkThere(sim);
});

test('no trip takes more than 5 minutes, however far', () => {
  const c = createSim(1).cfg;
  for (const au of [0.001, 0.5, 5, 30, 100, 160]) assert.ok(c.WARP_SPOOL + warpSeconds(au * c.UNITS_PER_AU, c) + 15 <= 300, `${au} AU`);
});

test('warp reaches a moon of a far gas giant, and works while time warp speeds up the planets', () => {
  const moon = createSim(481).world.bodies.filter((b) => b.kind === 'moon').pop().id;
  for (const scale of [1, 1000]) {
    const sim = start(moon);
    sim.clock.scale = scale;
    arrive(sim);
    checkThere(sim);
  }
});

test('taking the controls during warp drops back to normal speed at once', () => {
  const sim = start(OUTER);
  run(sim, 20);
  assert.equal(sim.warping, true);
  run(sim, sim.cfg.STEP, { ...emptyInput(), thrust: 1 });
  assert.equal(sim.autopilot, null);
  assert.equal(sim.warping, false);
  assert.ok(speedOf(sim) <= sim.cfg.MAX_SPEED + 1, `speed ${speedOf(sim)}`);
});

test('a short hop does not warp', () => {
  const sim = start(HOME);
  assert.equal(sim.autopilot.mode, 'approach');
});

test('warp needs a target', () => {
  assert.equal(engageWarp(createSim(1)), false);
});

test('every orbit ring warps to a far target, then finishes the order without overshooting', () => {
  for (const [order, ring] of [[engageOrbit, 'low'], [engageOrbit, 'medium'], [engageOrbit, 'high']]) {
    const sim = createSim(481);
    const giant = sim.world.bodies.filter((b) => b.kind === 'planet').reduce((a, b) => (b.radius > a.radius ? b : a));
    setTarget(sim, giant.id);
    order(sim, ring);
    assert.equal(sim.autopilot.mode, 'warp');
    const end = ring ? orbitRange(giant, sim.cfg, ring) : stopRange(giant, sim.cfg);
    let t = 0, closest = Infinity;
    for (; t < 400 && !sim.autopilot.arrived; t += sim.cfg.STEP) {
      step(sim, emptyInput(), sim.cfg.STEP);
      if (sim.autopilot.mode !== 'warp') closest = Math.min(closest, targetInfo(sim).range);
    }
    assert.ok(sim.autopilot.arrived, `${ring}: not there, ${targetInfo(sim).range} out`);
    assert.equal(sim.autopilot.mode, ring ? 'orbit' : 'approach');
    assert.ok(closest > end - 100, `${ring}: overshot to ${closest}, wanted ${end}`);
  }
});

test('a near target is flown to without warp', () => {
  const sim = createSim(481);
  setTarget(sim, sim.world.home);
  engageAutopilot(sim);
  assert.equal(sim.autopilot.mode, 'approach');
  engageOrbit(sim, 'high');
  assert.equal(sim.autopilot.mode, 'orbit');
});

test('Fly to never warps: a far target is flown to at cruise speed', () => {
  const sim = createSim(481);
  setTarget(sim, OUTER);
  assert.equal(engageAutopilot(sim), true);
  let top = 0;
  for (let t = 0; t < 120; t += sim.cfg.STEP) {
    step(sim, emptyInput(), sim.cfg.STEP);
    assert.equal(sim.autopilot.mode, 'approach');
    assert.equal(sim.warping, false);
    top = Math.max(top, speedOf(sim));
  }
  assert.ok(top > sim.cfg.CRUISE_SPEED * 0.99 && top <= sim.cfg.CRUISE_SPEED + 1, `top speed ${top}`);
});
