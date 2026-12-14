// The system list, on a tiny fake DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createList, listOrder } from '../ui/list.js';
import { createSim, setTarget, engageAutopilot, stopShip, step, emptyInput } from '../core/sim.js';

function node() {
  const h = {};
  return {
    style: {}, children: [],
    addEventListener: (t, f) => (h[t] ||= []).push(f), fire: (t, e = { preventDefault() {} }) => (h[t] || []).forEach((f) => f(e)),
    appendChild(c) { this.children.push(c); }, replaceChildren(...c) { this.children = c; }, blur() {},
  };
}

test('moons are listed under their planet, and every body appears once', () => {
  const bodies = createSim(42283).world.bodies, order = listOrder(bodies);
  assert.equal(order.length, bodies.length);
  assert.equal(new Set(order).size, bodies.length);
  let planet = null;
  for (const b of order) { if (b.kind === 'planet') planet = b; if (b.kind === 'moon') assert.equal(b.parent, planet.id); }
});

test('the list shows every body; click selects, right-click asks for the menu, Esc closes', () => {
  const win = node(), parent = node(), selected = [], menus = [];
  const list = createList(parent, (id) => selected.push(id), (id, x, y) => menus.push([id, x, y]), { createElement: node }, win);
  const el = parent.children[0], sim = createSim(42283);
  list.update(sim);
  assert.equal(el.children.length, 0, 'nothing is built while closed');
  list.toggle(); list.update(sim);
  assert.equal(el.children.length, sim.world.bodies.length + 1);
  assert.equal(el.children[0].children.map((h) => h.textContent.trim()).join(' '), 'NAME TYPE ZONE SIZE RANGE');
  assert.match(el.children[2].textContent, /^Planet 1 +Barren +Hot +\d+\.\d\d  [\d.]+ AU$/);
  el.children[2].fire('click');
  el.children[2].fire('contextmenu', { preventDefault() {}, clientX: 5, clientY: 6 });
  assert.deepEqual(selected, [1]);
  assert.deepEqual(menus, [[1, 5, 6]]);
  let stopped = false;
  win.fire('keydown', { key: 'Escape', stopImmediatePropagation: () => { stopped = true; } });
  assert.ok(stopped);
  assert.equal(el.style.display, 'none');
});

test('the destination stays marked while another body is selected', () => {
  const parent = node();
  const list = createList(parent, () => {}, () => {}, { createElement: node }, node());
  const el = parent.children[0], sim = createSim(42283);
  const row = (id) => el.children[1 + listOrder(sim.world.bodies).findIndex((b) => b.id === id)];
  list.toggle();
  setTarget(sim, 2);
  engageAutopilot(sim);
  list.update(sim);
  assert.equal(row(2).className, 'on dest');
  setTarget(sim, 0);
  step(sim, emptyInput());
  list.update(sim);
  assert.equal(row(0).className, 'on');
  assert.equal(row(2).className, 'dest');
  stopShip(sim);
  list.update(sim);
  assert.equal(row(2).className, '');
});

test('a column header sorts, then reverses, then goes back; moons stay under their planet', () => {
  const parent = node();
  const list = createList(parent, () => {}, () => {}, { createElement: node }, node());
  const el = parent.children[0], sim = createSim(42283), { bodies } = sim.world;
  list.toggle(); list.update(sim);
  const size = el.children[0].children[3];
  const shown = () => el.children.slice(1).map((r) => r.textContent);
  const own = shown();
  const sizes = () => shown().slice(1).filter((t) => !t.startsWith('  ')).map((t) => Number(t.slice(40, 45)));
  size.fire('click'); list.update(sim);
  assert.deepEqual(sizes(), [...sizes()].sort((a, b) => a - b));
  assert.ok(shown()[0].includes(' Star '), 'the star stays on top');
  size.fire('click'); list.update(sim);
  assert.deepEqual(sizes(), [...sizes()].sort((a, b) => b - a));
  const big = (b) => b.def?.radiusE ?? 0, order = listOrder(bodies, big, -1);
  assert.equal(order.length, bodies.length);
  let planet = null;
  for (const b of order) { if (b.kind === 'planet') planet = b; if (b.kind === 'moon') assert.equal(b.parent, planet.id); }
  size.fire('click'); list.update(sim);
  assert.deepEqual(shown(), own);
});
