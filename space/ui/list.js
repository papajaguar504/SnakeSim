// The system list: every body with its range, so far ones can be picked without finding them on screen.
// Left-click selects, right-click opens the orders menu (the same as on screen). Plain DOM: it never touches the sim.
import { TYPES } from '../core/planets.js';
import { fmtDistance } from '../core/science.js';

// Each planet followed by its moons; the asteroid and the star in their places.
export function listOrder(bodies) {
  const out = [];
  for (const b of bodies.filter((x) => x.kind !== 'moon')) out.push(b, ...bodies.filter((m) => m.kind === 'moon' && m.parent === b.id));
  return out;
}

export function rowText(body, ship, unitsPerAu) {
  const range = Math.max(0, Math.hypot(body.x - ship.x, body.y - ship.y, body.z - ship.z) - body.radius);
  const type = body.kind === 'star' ? 'star' : TYPES[body.type].label.toLowerCase();
  return `${body.kind === 'moon' ? '   ' : ''}${body.name}  (${type})  ${fmtDistance(range, unitsPerAu)}`;
}

export function createList(parent, onSelect, onMenu, doc = document, win = window) {
  const el = doc.createElement('div');
  el.id = 'list';
  el.style.display = 'none';
  parent.appendChild(el);
  let isOpen = false, rows = [];
  const close = () => { isOpen = false; el.style.display = 'none'; };
  // Esc closes the list and does nothing else: the target stays selected.
  win.addEventListener('keydown', (e) => { if (isOpen && e.key === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);
  el.addEventListener('contextmenu', (e) => e.preventDefault());

  function build(bodies) {
    const title = doc.createElement('div');
    title.textContent = 'System: click selects, right-click orders';
    rows = listOrder(bodies).map((body) => {
      const b = doc.createElement('button');
      // blur: a focused button would be "pressed" again by Space, which is the cruise key
      b.addEventListener('click', () => { b.blur(); onSelect(body.id); });
      b.addEventListener('contextmenu', (e) => { e.preventDefault(); onMenu(body.id, e.clientX, e.clientY); });
      return { body, el: b };
    });
    el.replaceChildren(title, ...rows.map((r) => r.el));
  }

  return {
    close,
    isOpen: () => isOpen,
    toggle() { isOpen = !isOpen; el.style.display = isOpen ? 'block' : 'none'; },
    // Every frame. Only the text changes, so a click is never lost to a rebuild.
    update(sim) {
      if (!isOpen) return;
      if (!rows.length) build(sim.world.bodies);
      for (const r of rows) {
        r.el.textContent = rowText(r.body, sim.ship, sim.cfg.UNITS_PER_AU);
        // 'on' is the selected body; 'dest' is the one the autopilot is flying to, circling or facing (green)
        r.el.className = [r.body.id === sim.target && 'on', r.body.id === sim.autopilot?.target && 'dest'].filter(Boolean).join(' ');
      }
    },
  };
}
