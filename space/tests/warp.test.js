// Warp: line up, charge, travel, drop out and hold station.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, step, setTarget, engageWarp, changeWarp, targetInfo, emptyInput, speedOf } from '../core/sim.js';
import { stopRange } from '../core/autopilot.js';

function start(id) {
  const sim = createSim(1234);
  setTarget(sim, id);
  assert.equal(engageWarp(sim), true);
  return sim;
}
const run = (sim, seconds, input = emptyInput()) => { for (let t = 0; t < seconds; t += sim.cfg.STEP) step(sim, input, sim.cfg.STEP); };
function arrive(sim) {
  let t = 0, top = 0;
  for (; t < 300 && !(sim.autopilot && sim.autopilot.arrived); t += sim.cfg.STEP) { step(sim, emptyInput(), sim.cfg.STEP); top = Math.max(top, speedOf(sim)); }
  return { t, top };
}

test('warp reaches the outermost planet in well under 5 minutes and holds station there', () => {
  const sim = start(sim_last());
  assert.equal(sim.autopilot.mode, 'warp');
  const { t, top } = arrive(sim);
  assert.ok(t < 90, `took ${t.toFixed(0)} s`);
  assert.ok(top > sim.cfg.CRUISE_SPEED * 5, `top speed ${top}`);
  const i = targetInfo(sim);
  assert.ok(Math.abs(i.range - stopRange(i.body, sim.cfg)) < 3 * sim.cfg.AP_ARRIVE, `range ${i.range}`);
});

function sim_last() { return createSim(1234).world.bodies.length - 1; }

test('warp still arrives when planets are sped up by time warp', () => {
  const sim = start(3);
  changeWarp(sim, 1);   // x10
  assert.ok(arrive(sim).t < 120);
});

test('taking the controls during warp drops back to normal speed at once', () => {
  const sim = start(sim_last());
  run(sim, 8);
  assert.equal(sim.warping, true);
  run(sim, sim.cfg.STEP, { ...emptyInput(), thrust: 1 });
  assert.equal(sim.autopilot, null);
  assert.equal(sim.warping, false);
  assert.ok(speedOf(sim) <= sim.cfg.MAX_SPEED + 1, `speed ${speedOf(sim)}`);
});

test('a short hop does not warp', () => {
  const sim = start(1);
  arrive(sim);
  engageWarp(sim);
  assert.equal(sim.autopilot.mode, 'approach');
});

test('warp needs a target', () => {
  assert.equal(engageWarp(createSim(1)), false);
});
