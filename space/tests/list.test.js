// The system list, on a tiny fake DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createList } from '../ui/list.js';
import { createSim } from '../core/sim.js';

function node() {
  const h = {};
  return {
    style: {}, children: [],
    addEventListener: (t, f) => (h[t] ||= []).push(f), fire: (t, e = { preventDefault() {} }) => (h[t] || []).forEach((f) => f(e)),
    appendChild(c) { this.children.push(c); }, replaceChildren(...c) { this.children = c; }, blur() {},
  };
}

test('the list shows every body; click selects, right-click asks for the menu, Esc closes', () => {
  const win = node(), parent = node(), selected = [], menus = [];
  const list = createList(parent, (id) => selected.push(id), (id, x, y) => menus.push([id, x, y]), { createElement: node }, win);
  const el = parent.children[0], sim = createSim(1234);
  list.update(sim);
  assert.equal(el.children.length, 0, 'nothing is built while closed');
  list.toggle(); list.update(sim);
  assert.equal(el.children.length, sim.world.bodies.length + 1);
  assert.match(el.children[2].textContent, /^Planet 1 {2}\(rocky\) {2}\d+$/);
  el.children[2].fire('click');
  el.children[2].fire('contextmenu', { preventDefault() {}, clientX: 5, clientY: 6 });
  assert.deepEqual(selected, [1]);
  assert.deepEqual(menus, [[1, 5, 6]]);
  let stopped = false;
  win.fire('keydown', { key: 'Escape', stopImmediatePropagation: () => { stopped = true; } });
  assert.ok(stopped);
  assert.equal(el.style.display, 'none');
});
