// The system list: every body with its range, so far ones can be picked without finding them on screen.
// Left-click selects, right-click opens the orders menu (the same as on screen). Plain DOM: it never touches the sim.
import { TYPES } from '../core/planets.js';
import { fmtDistance, zones, zoneShort, STARS } from '../core/science.js';

// Each planet followed by its moons; the asteroid and the star in their places.
export function listOrder(bodies) {
  const out = [];
  for (const b of bodies.filter((x) => x.kind !== 'moon')) out.push(b, ...bodies.filter((m) => m.kind === 'moon' && m.parent === b.id));
  return out;
}

// Columns are padded with spaces: the rows are in a monospace font and keep them.
const columns = (name, type, zone, size, range) => `${name.padEnd(18)}${type.padEnd(11)}${zone.padEnd(11)}${size.padStart(5)}  ${range}`;
export const HEADER = columns('NAME', 'TYPE', 'ZONE', 'SIZE', 'RANGE');

// Size is the radius as a multiple of Earth's. A moon has its planet's zone.
export function rowText(body, world, ship, unitsPerAu) {
  const range = fmtDistance(Math.max(0, Math.hypot(body.x - ship.x, body.y - ship.y, body.z - ship.z) - body.radius), unitsPerAu);
  if (body.kind === 'star') return columns(body.name, 'Star', '', '', range);
  const au = body.kind === 'moon' ? world.bodies[body.parent].def.au : body.def.au;
  const size = body.def.radiusE;
  return columns(`${body.kind === 'moon' ? '  ' : ''}${body.name}`, TYPES[body.type].short,
    zoneShort(au, zones(STARS[world.system.star.type])), size.toFixed(size >= 10 ? 1 : 2), range);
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
    title.textContent = `System: click selects, right-click orders\n${HEADER}`;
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
        r.el.textContent = rowText(r.body, sim.world, sim.ship, sim.cfg.UNITS_PER_AU);
        // 'on' is the selected body; 'dest' is the one the autopilot is flying to, circling or facing (green)
        r.el.className = [r.body.id === sim.target && 'on', r.body.id === sim.autopilot?.target && 'dest'].filter(Boolean).join(' ');
      }
    },
  };
}
