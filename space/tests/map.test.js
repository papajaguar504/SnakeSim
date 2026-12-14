// The system map's maths and its open/leave behaviour. Drawing itself is checked in a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../core/sim.js';
import { VIEW } from '../core/config.js';
import { fitView, toScreen, zoomAt, visibleBodies, pickBody, orbitPath, focusView, glideView, mapSwitch } from '../ui/map.js';

const W = 1600, H = 900;
const bodies = createSim(42283).world.bodies;
const moon = bodies.find((b) => b.kind === 'moon');
const planet = bodies[moon.parent];
const near = (b, scale) => ({ cx: b.x, cz: b.z, scale });

test('map opens with the star centred and every planet on screen', () => {
  const v = fitView(bodies, W, H);
  assert.deepEqual(toScreen(v, W, H, 0, 0), [W / 2, H / 2]);
  for (const b of bodies.filter((x) => x.kind !== 'moon')) {
    const [x, y] = toScreen(v, W, H, b.x, b.z);
    assert.ok(x > 0 && x < W && y > 0 && y < H, b.name);
  }
});

test('zooming keeps the point under the pointer in place, within limits', () => {
  const v = fitView(bodies, W, H), z = zoomAt(v, W, H, 1000, 200, 3, v.scale / 2, 4);
  const x = v.cx + (1000 - W / 2) / v.scale, zz = v.cz + (200 - H / 2) / v.scale;
  const [sx, sy] = toScreen(z, W, H, x, zz);
  assert.ok(Math.abs(sx - 1000) < 1e-6 && Math.abs(sy - 200) < 1e-6);
  assert.equal(zoomAt(v, W, H, 0, 0, 1e12, v.scale / 2, 4).scale, 4);
});

test('moons are hidden on the whole-system view and appear, clickable, when zoomed in', () => {
  assert.ok(!visibleBodies(bodies, fitView(bodies, W, H)).includes(moon));
  const v = near(planet, 0.1);
  assert.ok(visibleBodies(bodies, v).includes(moon));
  assert.equal(pickBody(bodies, v, W, H, ...toScreen(v, W, H, moon.x, moon.z)), moon.id);
  assert.equal(pickBody(bodies, v, W, H, W / 2, H / 2), planet.id);
  assert.equal(pickBody(bodies, v, W, H, 5, 5), null);
});

test('a body sits on its drawn orbit even at the closest zoom', () => {
  for (const b of bodies.filter((x) => x.def)) {
    const v = near(b, VIEW.MAP_MAX_SCALE);
    const pts = orbitPath(b.def, bodies[b.parent], v, W, H);
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay;
      const k = Math.max(0, Math.min(1, ((W / 2 - ax) * dx + (H / 2 - ay) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(ax + k * dx - W / 2, ay + k * dy - H / 2));
    }
    assert.ok(best < 1.5, `${b.name} is ${best} px off its orbit`);
    assert.ok(pts.length < 3000, `${b.name}: ${pts.length} points`);
  }
});

function parts(listOpen) {
  const log = [];
  let open = false, list = listOpen;
  const toggle = mapSwitch({
    map: { isOpen: () => open, open: () => { open = true; }, close: () => { open = false; } },
    controls: { setConsole: (on) => log.push(`console ${on}`) },
    list: { isOpen: () => list, close: () => { list = false; }, toggle: () => { list = !list; } },
    menu: { close: () => log.push('menu closed') },
    details: { close: () => log.push('details closed') },
  });
  return { toggle, log, state: () => ({ open, list }) };
}

test('the system list is put away for the map and comes back afterwards', () => {
  const t = parts(true);
  t.toggle(); assert.deepEqual(t.state(), { open: true, list: false });
  assert.deepEqual(t.log, ['menu closed', 'details closed', 'console true']);
  t.toggle(); assert.deepEqual(t.state(), { open: false, list: true });
});

test('a closed system list stays closed after the map', () => {
  const t = parts(false);
  t.toggle(); t.toggle();
  assert.deepEqual(t.state(), { open: false, list: false });
});

test('clicking a planet or its moon gives a close-up with every moon showing, clear of the console', () => {
  for (const [w, h] of [[W, H], [800, 600]]) {
    for (const b of bodies.filter((x) => x.kind !== 'star')) {
      const v = focusView(bodies, b.id, w, h);
      const root = b.kind === 'moon' ? bodies[b.parent] : b;
      for (const o of [root, ...bodies.filter((m) => m.kind === 'moon' && m.parent === root.id)]) {
        assert.ok(visibleBodies(bodies, v).includes(o), `${o.name} hidden`);
        const [x, y] = toScreen(v, w, h, o.x, o.z);
        assert.ok(x > 0 && x < w - VIEW.MAP_PANEL_PX && y > 0 && y < h, `${o.name} at ${x}, ${y} of ${w}x${h}`);
      }
    }
  }
  assert.deepEqual(focusView(bodies, 0, W, H), fitView(bodies, W, H), 'the star shows the whole system');
});

test('the glide starts and ends where it should, and the body stays on screen all the way, in and out', () => {
  const far = bodies.filter((b) => b.kind === 'planet').pop();
  const whole = fitView(bodies, W, H), close = focusView(bodies, far.id, W, H);
  for (const [from, to] of [[whole, close], [close, whole]]) {
    const start = glideView(from, to, far, 0, W, H);   // same as 'from' to well under a pixel
    assert.ok(Math.hypot(start.cx - from.cx, start.cz - from.cz) * from.scale < 1e-3 && Math.abs(start.scale / from.scale - 1) < 1e-9);
    assert.equal(glideView(from, to, far, 1, W, H), to);
    for (let e = 0; e <= 1; e += 0.02) {
      const [x, y] = toScreen(glideView(from, to, far, e, W, H), W, H, far.x, far.z);
      assert.ok(x >= 0 && x <= W && y >= 0 && y <= H, `off screen at ${e.toFixed(2)}: ${x}, ${y}`);
    }
  }
});
