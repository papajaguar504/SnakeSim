// Guards the controls contract (see ../CONTROLS.md) through the REAL input module and the REAL simulation.
// If one of these fails, a decided control was broken. Fix the code, not the test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, step, resetShip, emptyInput, speedOf } from '../core/sim.js';
import { CONFIG as C } from '../core/config.js';

// A tiny fake browser: just enough for input/controls.js to attach to.
function fakeTarget() {
  const h = {};
  return { addEventListener: (t, f) => (h[t] ||= []).push(f), fire: (t, e = {}) => (h[t] || []).forEach((f) => f({ preventDefault() {}, ...e })), style: {}, setPointerCapture() {}, classList: { add() {}, remove() {} } };
}
async function setup() {
  const win = fakeTarget(), canvas = fakeTarget(), pad = { querySelectorAll: () => [] };
  globalThis.addEventListener = (t, f) => win.addEventListener(t, f);
  const { createControls } = await import('../input/controls.js?' + Math.random());
  const controls = createControls(canvas, pad);
  const sim = createSim(1, { ...C, COLLISIONS: false });   // the origin is inside the star
  resetShip(sim, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
  return {
    win, canvas, controls, sim,
    key: (k) => win.fire('keydown', { key: k }),
    unkey: (k) => win.fire('keyup', { key: k }),
    mouse: (button, type = 'down', x = 100, y = 100) => canvas.fire(type === 'down' ? 'pointerdown' : type === 'up' ? 'pointerup' : 'pointermove', { button, pointerType: 'mouse', pointerId: 1, clientX: x, clientY: y }),
    // Run real frames: sample the controls, then step the simulation, like main.js does.
    fly(seconds) { for (let i = 0; i < Math.round(seconds / C.STEP); i++) { const input = controls.sample(); step(sim, input, C.STEP); } },
  };
}

test('W+D with no mouse button turns the ship and does not strafe', async () => {
  const t = await setup();
  t.key('w'); t.key('d'); t.fly(1.5);
  assert.ok(Math.abs(t.sim.ship.yaw) > 0.3, `yaw ${t.sim.ship.yaw}`);
});

test('W+A and W+D turn in opposite directions', async () => {
  const a = await setup(), d = await setup();
  a.key('w'); a.key('a'); a.fly(1.5);
  d.key('w'); d.key('d'); d.fly(1.5);
  assert.ok(a.sim.ship.yaw * d.sim.ship.yaw < 0 && Math.abs(a.sim.ship.yaw) > 0.3);
});

test('W+D with the right mouse held strafes: heading unchanged', async () => {
  const t = await setup();
  t.mouse(2, 'down'); t.key('w'); t.key('d'); t.fly(1.5);
  assert.ok(Math.abs(t.sim.ship.yaw) < 0.02, `yaw ${t.sim.ship.yaw}`);
  assert.ok(t.sim.ship.x > C.MAX_SPEED * 0.05, 'moved sideways');
});

test('D alone (no thrust) strafes and does not turn', async () => {
  const t = await setup();
  t.key('d'); t.fly(1.5);
  assert.ok(Math.abs(t.sim.ship.yaw) < 0.02);
  assert.ok(t.sim.ship.x > C.MAX_SPEED * 0.05);
});

test('cruise counts as thrusting: A/D turns in cruise too', async () => {
  const t = await setup();
  t.key(' '); t.key('d'); t.fly(1.5);
  assert.ok(Math.abs(t.sim.ship.yaw) > 0.3);
});

test('releasing the right mouse (button up, cancel, or a left click) never leaves steering stuck on', async () => {
  const t = await setup();
  t.mouse(2, 'down'); assert.equal(t.controls.sample().steering, true);
  t.mouse(2, 'up'); assert.equal(t.controls.sample().steering, false);
  t.mouse(2, 'down'); t.canvas.fire('pointercancel'); assert.equal(t.controls.sample().steering, false);
  t.mouse(0, 'down'); t.mouse(0, 'up'); assert.equal(t.controls.sample().steering, false);
  t.key('w'); t.key('d'); t.fly(1);
  assert.ok(Math.abs(t.sim.ship.yaw) > 0.2, 'turns after all of that');
});

test('left-drag looks around: it never steers or changes heading', async () => {
  const t = await setup();
  t.key('w'); t.mouse(0, 'down', 100, 100); t.mouse(0, 'move', 40, 60);
  const look = t.controls.takeLook();
  assert.equal(look.active, true);
  assert.ok(look.dyaw !== 0);
  t.fly(1);
  assert.ok(Math.abs(t.sim.ship.yaw) < 1e-9);
  assert.equal(t.controls.sample().steering, false);
});

test('the camera stays where the pilot leaves it: no easing back behind the ship', async () => {
  const { VIEW } = await import('../core/config.js');
  assert.equal(VIEW.RECENTER, 0);
});

test('C asks for the camera back behind the ship and leaves the ship and autopilot alone', async () => {
  const t = await setup();
  const { setTarget, engageAutopilot } = await import('../core/sim.js');
  setTarget(t.sim, 1); engageAutopilot(t.sim);
  t.key('c'); t.fly(0.1);
  assert.ok(t.sim.autopilot);
  assert.equal(t.controls.takeCommands().center, true);
  assert.equal(t.controls.takeCommands().center, false, 'one press is one command');
});

test('the mouse wheel zooms the camera only and does not disturb the autopilot', async () => {
  const t = await setup();
  const { setTarget, engageAutopilot } = await import('../core/sim.js');
  setTarget(t.sim, 1); engageAutopilot(t.sim);
  t.canvas.fire('wheel', { deltaY: 100, deltaMode: 0 }); t.fly(0.1);
  assert.ok(t.sim.autopilot);
  assert.equal(t.controls.takeZoom(), 100);
  assert.equal(t.controls.takeZoom(), 0);
});

test('L asks for the system list, once per press, and leaves the autopilot running', async () => {
  const t = await setup();
  const { setTarget, engageAutopilot } = await import('../core/sim.js');
  setTarget(t.sim, 1); engageAutopilot(t.sim);
  t.key('l'); t.fly(0.1);
  assert.ok(t.sim.autopilot);
  assert.equal(t.controls.takeCommands().list, true);
  assert.equal(t.controls.takeCommands().list, false);
});

test('right-drag steers the ship', async () => {
  const t = await setup();
  t.mouse(2, 'down', 100, 100); t.mouse(2, 'move', 40, 100);
  const s = t.controls.sample();
  assert.equal(s.steering, true);
  assert.ok(s.steerYaw > 0, 'drag left steers left (positive yaw)');
});

test('a right click that moves under 5 px asks for the menu and leaves the autopilot running', async () => {
  const t = await setup();
  const { setTarget, engageAutopilot } = await import('../core/sim.js');
  setTarget(t.sim, 1); engageAutopilot(t.sim);
  t.mouse(2, 'down', 100, 100); t.mouse(2, 'move', 103, 101); t.fly(0.5);
  assert.ok(t.sim.autopilot, 'holding the button still does not cancel');
  t.mouse(2, 'up', 103, 101); t.fly(0.1);
  assert.ok(t.sim.autopilot);
  assert.deepEqual(t.controls.takeCommands().menu, { x: 103, y: 101 });
  assert.equal(t.controls.takeCommands().menu, null, 'one click is one command');
});

test('a right-drag of 5 px or more cancels the autopilot and asks for no menu', async () => {
  const t = await setup();
  const { setTarget, engageAutopilot } = await import('../core/sim.js');
  setTarget(t.sim, 1); engageAutopilot(t.sim);
  t.mouse(2, 'down', 100, 100); t.mouse(2, 'move', 60, 100); t.fly(0.1);
  assert.equal(t.sim.autopilot, null);
  t.mouse(2, 'move', 100, 100); t.mouse(2, 'up', 100, 100);   // dragged away and back: still a drag
  assert.equal(t.controls.takeCommands().menu, null);
});

test('a small left click picks, a left drag does not', async () => {
  const t = await setup();
  t.mouse(0, 'down', 100, 100); t.mouse(0, 'up', 102, 101);
  assert.deepEqual(t.controls.takeCommands().pick, { x: 102, y: 101 });
  t.mouse(0, 'down', 100, 100); t.mouse(0, 'move', 160, 100); t.mouse(0, 'up', 160, 100);
  assert.equal(t.controls.takeCommands().pick, null);
});

test('keys: shift boosts, T and Escape queue every press, comma and period warp', async () => {
  const t = await setup();
  t.key('Shift'); assert.equal(t.controls.sample().boost, true); t.unkey('Shift');
  t.key('t'); t.key('t'); t.key('Escape');
  assert.deepEqual(t.controls.takeCommands().target, ['cycle', 'cycle', 'clear']);
  t.key('.'); t.key(',');   // time speed-up was removed (Commander, 2026-12-13): these keys do nothing
  assert.equal('warp' in t.controls.takeCommands(), false);
});

test('losing focus releases every held key', async () => {
  const t = await setup();
  t.key('w'); t.key('d'); t.win.fire('blur');
  const s = t.controls.sample();
  assert.equal(s.thrust, 0); assert.equal(s.side, 0);
});

test('speeds stay as decided: normal top speed 3.34 (200 km/s), cruise 500', () => {
  assert.equal(C.MAX_SPEED, 3.34);
  assert.equal(C.CRUISE_SPEED, 500);
  const sim = createSim(1, { ...C, COLLISIONS: false }); resetShip(sim, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
  const input = { ...emptyInput(), thrust: 1 };
  for (let i = 0; i < 600; i++) step(sim, input, C.STEP);
  assert.ok(Math.abs(speedOf(sim) - 3.34) < 0.02);
});

test('a right-mouse release the page never saw cannot leave steering stuck (A/D must still turn)', async () => {
  const t = await setup();
  t.mouse(2, 'down');
  t.canvas.fire('pointermove', { pointerType: 'mouse', buttons: 0, clientX: 120, clientY: 100 });   // moved with no button down
  assert.equal(t.controls.sample().steering, false);
  t.mouse(2, 'down'); t.win.fire('pointerup');
  assert.equal(t.controls.sample().steering, false, 'released outside the canvas');
  t.mouse(2, 'down'); t.win.fire('blur');
  assert.equal(t.controls.sample().steering, false, 'window lost focus');
  t.key('w'); t.key('d'); t.fly(1);
  assert.ok(Math.abs(t.sim.ship.yaw) > 0.2);
});

test('G engages fly-to on the selected target, and any flying key then cancels it', async () => {
  const t = await setup();
  t.key('g'); assert.equal(t.controls.takeCommands().go, true);
  assert.equal(t.controls.takeCommands().go, false, 'one press is one command');
  const { setTarget, engageAutopilot } = await import('../core/sim.js');
  setTarget(t.sim, 1); engageAutopilot(t.sim);
  t.fly(0.5); assert.ok(t.sim.autopilot, 'runs with hands off');
  t.key('w'); t.fly(0.1); assert.equal(t.sim.autopilot, null, 'W takes the controls back');
});

test('O asks to orbit the target, once per press', async () => {
  const t = await setup();
  t.key('o'); assert.equal(t.controls.takeCommands().orbit, true);
  assert.equal(t.controls.takeCommands().orbit, false);
});

test('M asks for the map once per press, and holding it does not flicker', async () => {
  const t = await setup();
  t.key('m'); t.win.fire('keydown', { key: 'm', repeat: true });
  assert.equal(t.controls.takeCommands().map, true);
  assert.equal(t.controls.takeCommands().map, false);
});

test('on the map, flying keys do nothing, and a key held when it opens is let go', async () => {
  const t = await setup();
  t.key('w'); t.controls.setConsole(true);
  t.key('w'); t.key('d'); t.key(' '); t.key('ArrowLeft'); t.key('Shift'); t.fly(1);
  assert.equal(speedOf(t.sim), 0);
  assert.equal(t.sim.ship.yaw, 0);
  t.controls.setConsole(false);
  t.key('w'); t.fly(1);
  assert.ok(speedOf(t.sim) > 0, 'flying works again after leaving');
});

test('on the map G, O, T, X and Home still work, and Esc only leaves it', async () => {
  const t = await setup();
  t.controls.setConsole(true);
  t.key('g'); t.key('o'); t.key('t'); t.key('x'); t.key('Home'); t.key('Escape');
  const c = t.controls.takeCommands();
  assert.ok(c.go && c.orbit && c.stop && c.reset && c.map);
  assert.deepEqual(c.target, ['cycle'], 'Esc does not clear the target from the map');
  t.controls.setConsole(false);
  t.win.fire('keydown', { key: 'Escape', repeat: true });
  assert.deepEqual(t.controls.takeCommands().target, [], 'Esc held a moment too long keeps the target');
  t.key('Escape');
  const d = t.controls.takeCommands();
  assert.deepEqual(d.target, ['clear']);
  assert.equal(d.map, false);
});
