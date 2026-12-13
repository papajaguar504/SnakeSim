// The on-screen readout, run against the real simulation with a stand-in for the page element.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, setTarget, engageAutopilot, emptyInput } from '../core/sim.js';
import { createHud } from '../ui/hud.js';
import { bodyVelocity } from '../core/world.js';

function readout(sim, input = emptyInput()) {
  const el = { innerHTML: '' };
  createHud(el).update(sim, input);
  return el.innerHTML;
}

test('the readout shows speed relative to the body the ship moves with, named, and against the star', () => {
  const sim = createSim(481), home = sim.world.bodies[sim.world.home];
  const match = (extra) => {   // move with the home planet, plus `extra` units/s of our own
    const v = bodyVelocity(sim.world.bodies, home, sim.worldT), k = sim.clock.scale;
    Object.assign(sim.ship, { vx: v.x * k + extra, vy: v.y * k, vz: v.z * k });
  };
  match(0);
  assert.ok(readout(sim).startsWith(`Speed 0 km/s (${home.name})<br>`), readout(sim));
  match(sim.cfg.MAX_SPEED);
  assert.ok(readout(sim).startsWith(`Speed 200 km/s (${home.name})<br>`), readout(sim));
  assert.match(readout(sim), /<br>Against the star: [\d,.]+ km\/s<br>/);
  assert.ok(readout(sim, { ...emptyInput(), cruise: true }).includes('CRUISE'));
  sim.clock.scale = 1000;
  match(0);
  assert.ok(readout(sim).startsWith(`Speed 0 km/s (${home.name})<br>`), 'parked reads 0 under time warp too');
  Object.assign(sim.ship, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
  assert.ok(readout(sim).startsWith('Speed 0 km/s (star)<br>Star:'), 'in open space there is one speed');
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
