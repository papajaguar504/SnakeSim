// The system list: every body with its range, so far ones can be picked without finding them on screen.
// Left-click selects, right-click opens the orders menu (the same as on screen). Plain DOM: it never touches the sim.

export function rowText(body, ship) {
  const range = Math.max(0, Math.hypot(body.x - ship.x, body.y - ship.y, body.z - ship.z) - body.radius);
  const type = body.kind === 'star' ? 'star' : body.def.gas ? 'gas giant' : 'rocky';
  return `${body.name}  (${type})  ${range.toFixed(0)}`;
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
    rows = bodies.map((body) => {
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
    toggle() { isOpen = !isOpen; el.style.display = isOpen ? 'block' : 'none'; },
    // Every frame. Only the text changes, so a click is never lost to a rebuild.
    update(sim) {
      if (!isOpen) return;
      if (!rows.length) build(sim.world.bodies);
      for (const r of rows) {
        r.el.textContent = rowText(r.body, sim.ship);
        r.el.className = r.body.id === sim.target ? 'on' : '';
      }
    },
  };
}
