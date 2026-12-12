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
  const menu = createMenu(parent, (action, id) => chosen.push([action, id]), { createElement: node }, win);
  return { win, menu, chosen, el: parent.children[0] };
}

test('the menu offers Cancel autopilot only while one is active', () => {
  assert.deepEqual(menuItems(false).map((i) => i.action), ['fly', 'orbit']);
  assert.deepEqual(menuItems(true).map((i) => i.action), ['fly', 'orbit', 'cancel']);
});

test('choosing an entry reports the body and closes the menu', () => {
  const t = setup();
  t.menu.open(790, 590, { id: 2, name: 'P2' }, false);
  assert.equal(t.el.style.left, '700px', 'kept inside the window');
  t.el.children[2].fire('click');
  assert.deepEqual(t.chosen, [['orbit', 2]]);
  assert.equal(t.el.style.display, 'none');
});

test('Esc or a press elsewhere closes the menu; Esc goes no further, so the target stays', () => {
  const t = setup();
  let stopped = 0;
  const esc = () => t.win.fire('keydown', { key: 'Escape', stopImmediatePropagation: () => stopped++ });
  t.menu.open(10, 10, { id: 1, name: 'P1' }, false);
  esc();
  assert.equal(t.el.style.display, 'none');
  esc();
  assert.equal(stopped, 1, 'with no menu open, Esc is left alone');
  t.menu.open(10, 10, { id: 1, name: 'P1' }, false);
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
