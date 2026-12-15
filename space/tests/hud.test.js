// The on-screen readout, run against the real simulation with a stand-in for the page element.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, resetShip, newGame, setTarget, engageAutopilot, engageWarp, step, emptyInput } from '../core/sim.js';
import { createHud } from '../ui/hud.js';
import { bodyVelocity } from '../core/world.js';

function readout(sim, input = emptyInput()) {
  const el = { innerHTML: '' };
  createHud(el).update(sim, input);
  return el.innerHTML;
}

test('the readout shows speed relative to the body the ship moves with, named, on one line', () => {
  const sim = createSim(42283), home = sim.world.bodies[sim.world.home];
  const match = (extra) => {   // move with the home planet, plus `extra` units/s of our own
    const v = bodyVelocity(sim.world.bodies, home, sim.worldT);
    Object.assign(sim.ship, { vx: v.x + extra, vy: v.y, vz: v.z });
  };
  match(0);
  assert.ok(readout(sim).includes(`<br>Speed 0 km/s (${home.name})<br>`), readout(sim));
  match(sim.cfg.MAX_SPEED);
  assert.ok(readout(sim).includes(`<br>Speed 200 km/s (${home.name})<br>`), readout(sim));
  assert.equal(readout(sim).match(/km\/s/g).length, 1, 'there is only one speed line');
  assert.ok(readout(sim, { ...emptyInput(), cruise: true }).includes('CRUISE'));
  assert.ok(!readout(sim).includes('Time x'), 'there is no time speed-up to show');
  resetShip(sim, { x: 0, y: 0, z: 0 });
  assert.ok(readout(sim).includes('<br>Speed 0 km/s (star)<br>'), 'in open space it is measured against the star');
});

test('the readout starts with system, star, planets, faction and target, in that order', () => {
  const sim = createSim(42283), { system } = sim.world;
  const lines = readout(sim).split('<br>');
  assert.match(lines[0], /^System: SS-\d{4}$/);
  assert.match(lines[1], new RegExp(`^Star: ${system.star.type}, \\S+ \\S+ \\S+$`));
  assert.equal(lines[2], `Planets: ${system.planets.length}`);
  assert.equal(lines[3], 'Faction: Unclaimed');
  assert.match(lines[4], /^Target: /);
});

test('the readout names the target and what the autopilot is doing', () => {
  const sim = createSim(42283), home = sim.world.bodies[sim.world.home];
  assert.match(readout(sim), /Target: none/);
  setTarget(sim, home.id);
  engageAutopilot(sim);
  const text = readout(sim);
  assert.ok(text.includes(`Target: ${home.name}`), text);
  assert.ok(text.includes(`AUTOPILOT: flying to ${home.name}`), text);
});

test('a message says when the ship enters and leaves warp, and Home does not count as leaving', () => {
  const sim = createSim(42283), banner = { textContent: '', className: '' };
  const hud = createHud({ innerHTML: '' }, banner);
  const run = (until) => {
    for (let i = 0; i < 60 * 300 && sim.warping !== until; i++) step(sim, emptyInput());
    assert.equal(sim.warping, until);
    hud.update(sim, emptyInput());
  };
  setTarget(sim, sim.world.bodies.filter((b) => b.kind === 'planet').at(-1).id);
  engageWarp(sim);
  hud.update(sim, emptyInput());
  assert.equal(banner.textContent, '', 'lining up and charging are not yet warp');
  run(true);
  assert.equal(banner.textContent, 'Entering warp...');
  run(false);
  assert.equal(banner.textContent, 'Leaving warp...');
  assert.equal(banner.className, 'show');
  setTarget(sim, sim.world.home);
  engageWarp(sim);
  run(true);
  banner.textContent = '';
  for (let i = 0; i < 60 * 300 && sim.warping; i++) step(sim, emptyInput());
  step(sim, { ...emptyInput(), thrust: 1 });   // a key held at the drop-out, before the next frame is drawn
  assert.equal(sim.autopilot, null);
  hud.update(sim, emptyInput());
  assert.equal(banner.textContent, 'Leaving warp...');
  setTarget(sim, sim.world.bodies.filter((b) => b.kind === 'planet').at(-1).id);
  engageWarp(sim);
  run(true);
  newGame(sim);
  hud.update(sim, emptyInput());
  assert.equal(banner.className, '');
});

test('the HUD works in a system with no planet (a blue giant, seed 67)', () => {
  const sim = createSim(67), el = { innerHTML: '' };
  assert.equal(sim.world.system.planets.length, 0);
  createHud(el, { textContent: '', className: '' }).update(sim, emptyInput());
  assert.ok(el.innerHTML.includes('Planets: 0') && el.innerHTML.includes('Nearest: none'), el.innerHTML);
});
