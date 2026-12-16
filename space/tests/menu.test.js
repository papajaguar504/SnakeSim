// The right-click menu, on a tiny fake DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMenu, menuItems } from '../ui/menu.js';
import { createSim, setTarget, engageAutopilot, cancelAutopilot } from '../core/sim.js';

function node() {
  const h = {};
  return {
    style: {}, children: [], offsetWidth: 100, offsetHeight: 80,
    addEventListener: (t, f) => (h[t] ||= []).push(f), fire: (t, e) => (h[t] || []).forEach((f) => f(e)),
    appendChild(c) { this.children.push(c); }, replaceChildren(...c) { this.children = c; },
    contains(x) { return x === this || this.children.includes(x); },
  };
}
function setup() {
  const win = Object.assign(node(), { innerWidth: 800, innerHeight: 600 }), parent = node(), chosen = [];
  const menu = createMenu(parent, (action, id, ring) => chosen.push([action, id, ring]), { createElement: node }, win);
  return { win, menu, chosen, el: parent.children[0] };
}

test('the menu offers Cancel autopilot only while one is active', () => {
  assert.deepEqual(menuItems({ radius: 500 }, false).map((i) => i.ring || i.action), ['warp', 'fly', 'low', 'medium', 'high', 'align', 'details']);
  assert.deepEqual(menuItems({ radius: 500 }, true).map((i) => i.ring || i.action), ['warp', 'fly', 'low', 'medium', 'high', 'align', 'details', 'cancel']);
});

test('while travelling in warp the menu gives no orders, only Details', () => {
  assert.deepEqual(menuItems({ radius: 500 }, true, undefined, true).map((i) => i.action), ['details']);
});

test('choosing an entry reports the body and closes the menu', () => {
  const t = setup();
  t.menu.open(790, 590, { id: 2, name: 'P2', radius: 500 }, false);
  assert.equal(t.el.style.left, '700px', 'kept inside the window');
  t.el.children[3].fire('click');
  assert.deepEqual(t.chosen, [['orbit', 2, 'low']]);
  assert.equal(t.el.style.display, 'none');
});

test('Esc or a press elsewhere closes the menu; Esc goes no further, so the target stays', () => {
  const t = setup();
  let stopped = 0;
  const esc = () => t.win.fire('keydown', { key: 'Escape', stopImmediatePropagation: () => stopped++ });
  t.menu.open(10, 10, { id: 1, name: 'P1', radius: 500 }, false);
  esc();
  assert.equal(t.el.style.display, 'none');
  esc();
  assert.equal(stopped, 1, 'with no menu open, Esc is left alone');
  t.menu.open(10, 10, { id: 1, name: 'P1', radius: 500 }, false);
  t.win.fire('pointerdown', { target: t.el.children[1] });
  assert.equal(t.el.style.display, 'block', 'a press inside keeps it open');
  t.win.fire('pointerdown', { target: {} });
  assert.equal(t.el.style.display, 'none');
});

test('cancelling the autopilot keeps the ship moving and the target selected', () => {
  const sim = createSim(1);
  setTarget(sim, 1); engageAutopilot(sim);
  sim.ship.vx = 5;
  cancelAutopilot(sim);
  assert.equal(sim.autopilot, null);
  assert.equal(sim.ship.vx, 5);
  assert.equal(sim.target, 1);
});

test('a pulsar has one Orbit entry, the 100,000 km ring, on O; other bodies keep three', () => {
  const pulsar = { radius: 0.2, orbitMinKm: 100000 };
  const items = menuItems(pulsar, false);
  assert.deepEqual(items.map((i) => i.ring || i.action), ['warp', 'fly', 'medium', 'align', 'details']);
  assert.equal(items.find((i) => i.action === 'orbit').key, 'O');
  assert.match(items.find((i) => i.action === 'orbit').label, /100,?000 km/);
});
