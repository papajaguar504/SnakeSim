// The system list: every body with its range, so far ones can be picked without finding them on screen.
// Left-click selects, right-click opens the orders menu (the same as on screen). Plain DOM: it never touches the sim.
import { TYPES } from '../core/planets.js';
import { fmtDistance, zones, zoneShort, STARS } from '../core/science.js';

// Each planet followed by its moons; the asteroid and the star in their places. With `by` (a value for a body), the star
// stays on top, everything round it is sorted, and moons stay under their planet, sorted among themselves.
export function listOrder(bodies, by, dir = 1) {
  const sorted = (rows) => (by ? [...rows].sort((a, b) => dir * compare(by(a), by(b)) || a.id - b.id) : rows);
  const top = bodies.filter((x) => x.kind !== 'moon');
  const out = by ? top.filter((x) => x.kind === 'star') : [];
  for (const b of sorted(by ? top.filter((x) => x.kind !== 'star') : top)) out.push(b, ...sorted(bodies.filter((m) => m.kind === 'moon' && m.parent === b.id)));
  return out;
}

const compare = (a, b) => (typeof a === 'string' ? a.localeCompare(b, 'en', { numeric: true }) : a - b);

// Columns are padded with spaces: the rows are in a monospace font and keep them.
const WIDTHS = [20, 11, 11];   // 20: "Wormhole to Genesis" fits
const columns = (name, type, zone, size, range) => `${name.padEnd(WIDTHS[0])}${type.padEnd(WIDTHS[1])}${zone.padEnd(WIDTHS[2])}${size.padStart(5)}  ${range}`;

const rangeTo = (body, ship) => Math.max(0, Math.hypot(body.x - ship.x, body.y - ship.y, body.z - ship.z) - body.radius);
const zoneOf = (body, world) => zoneShort(body.kind === 'moon' ? world.bodies[body.parent].def.au : body.def.au, zones(world.system.star));

// Size is the radius as a multiple of Earth's. A moon has its planet's zone.
export function rowText(body, world, ship, unitsPerAu) {
  const range = fmtDistance(rangeTo(body, ship), unitsPerAu);
  if (body.kind === 'star') return columns(body.name, 'Star', '', '', range);
  if (body.kind === 'wormhole') return columns(body.name, 'Wormhole', '', '', range);
  const size = body.def.radiusE;
  return columns(`${body.kind === 'moon' ? '  ' : ''}${body.name}`, TYPES[body.type].short,
    zoneOf(body, world), size.toFixed(size >= 10 ? 1 : 2), range);
}

// The column headers. Each sorts by what its column shows (the zones from hot to cold, not by spelling).
const ZONES = ['Hot', 'Habitable', 'Cold'];
const SORTS = [
  { label: 'NAME', value: (b) => b.name },
  { label: 'TYPE', value: (b) => (b.kind === 'wormhole' ? 'Wormhole' : TYPES[b.type]?.short ?? '') },
  { label: 'ZONE', value: (b, sim) => (b.def ? ZONES.indexOf(zoneOf(b, sim.world)) : -1) },
  { label: 'SIZE', value: (b) => b.def?.radiusE ?? 0 },
  { label: 'RANGE', value: (b, sim) => rangeTo(b, sim.ship) },
];

export function createList(parent, onSelect, onMenu, doc = document, win = window) {
  const el = doc.createElement('div');
  el.id = 'list';
  el.style.display = 'none';
  parent.appendChild(el);
  let isOpen = false, rows = [], heads = [], header = null, last = null;
  let sort = null;   // { column, dir }, or the system's own order
  const close = () => { isOpen = false; el.style.display = 'none'; };
  // Esc closes the list and does nothing else: the target stays selected.
  win.addEventListener('keydown', (e) => { if (isOpen && e.key === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);
  el.addEventListener('contextmenu', (e) => e.preventDefault());

  // The order is taken at the click and then left alone, so rows do not move under the pointer as ranges change.
  function arrange() {
    const by = sort && ((body) => SORTS[sort.column].value(body, last));
    const order = listOrder(last.world.bodies, by, sort?.dir);
    el.replaceChildren(header, ...order.map((body) => rows[body.id].el));
    heads.forEach((h, i) => {
      const text = SORTS[i].label + (sort?.column === i ? (sort.dir > 0 ? '\u25b2' : '\u25bc') : '');
      h.textContent = i < WIDTHS.length ? text.padEnd(WIDTHS[i]) : i === 3 ? `${text.padStart(5)}  ` : text;
    });
  }

  function build(bodies) {
    header = doc.createElement('div');
    heads = SORTS.map((_, column) => {
      const h = doc.createElement('button');
      // One click sorts, a second reverses, a third goes back to the system's own order
      h.addEventListener('click', () => {
        h.blur();
        sort = sort?.column !== column ? { column, dir: 1 } : sort.dir > 0 ? { column, dir: -1 } : null;
        arrange();
      });
      header.appendChild(h);
      return h;
    });
    rows = bodies.map((body) => {   // a body's id is its place in this list
      const b = doc.createElement('button');
      // blur: a focused button would be "pressed" again by Space, which is the cruise key
      b.addEventListener('click', () => { b.blur(); onSelect(body.id); });
      b.addEventListener('contextmenu', (e) => { e.preventDefault(); onMenu(body.id, e.clientX, e.clientY); });
      return { body, el: b };
    });
    arrange();
  }

  return {
    close,
    reset() { rows = []; header = null; sort = null; },   // a new system: the rows are built again at the next update
    isOpen: () => isOpen,
    toggle() { isOpen = !isOpen; el.style.display = isOpen ? 'block' : 'none'; },
    // Every frame. Only the text changes, so a click is never lost to a rebuild.
    update(sim) {
      if (!isOpen) return;
      last = sim;
      if (!rows.length) build(sim.world.bodies);
      for (const r of rows) {
        r.el.textContent = rowText(r.body, sim.world, sim.ship, sim.cfg.UNITS_PER_AU);
        // 'on' is the selected body; 'dest' is the one the autopilot is flying to, circling or facing (green)
        r.el.className = [r.body.id === sim.target && 'on', r.body.id === sim.autopilot?.target && 'dest'].filter(Boolean).join(' ');
      }
    },
  };
}
