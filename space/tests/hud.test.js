// The on-screen readout, run against the real simulation with a stand-in for the page element.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, setTarget, engageAutopilot, emptyInput } from '../core/sim.js';
import { createHud } from '../ui/hud.js';

function readout(sim, input = emptyInput()) {
  const el = { innerHTML: '' };
  createHud(el).update(sim, input);
  return el.innerHTML;
}

test('the readout shows speed in km/s, and CRUISE while cruising', () => {
  const sim = createSim(481);
  assert.match(readout(sim), /Speed 0 km\/s<br>/);
  sim.ship.vx = sim.cfg.MAX_SPEED;
  assert.match(readout(sim), /Speed 200 km\/s<br>/);
  assert.match(readout(sim, { ...emptyInput(), cruise: true }), /Speed 200 km\/s {2}CRUISE/);
});

test('the readout names the target and what the autopilot is doing', () => {
  const sim = createSim(481), home = sim.world.bodies[sim.world.home];
  assert.match(readout(sim), /Target: none/);
  setTarget(sim, home.id);
  engageAutopilot(sim);
  const text = readout(sim);
  assert.ok(text.includes(`Target: ${home.name}`), text);
  assert.ok(text.includes(`AUTOPILOT: flying to ${home.name}`), text);
});
