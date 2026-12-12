// The right-click menu on a planet or the star. Plain DOM: it reports the chosen action and never touches the sim.

// The entries to offer. "Cancel autopilot" only while one is flying.
export function menuItems(autopilotActive) {
  const items = [{ action: 'fly', label: 'Fly to', key: 'G' }, { action: 'orbit', label: 'Orbit', key: 'O' }];
  if (autopilotActive) items.push({ action: 'cancel', label: 'Cancel autopilot', key: '' });
  return items;
}

export function createMenu(parent, onChoose, doc = document, win = window) {
  const el = doc.createElement('div');
  el.id = 'menu';
  el.style.display = 'none';
  parent.appendChild(el);
  let isOpen = false;
  const close = () => { isOpen = false; el.style.display = 'none'; };

  // A press anywhere else closes it (and still does its normal job). Esc closes it and nothing more: the target stays.
  win.addEventListener('pointerdown', (e) => { if (isOpen && !el.contains(e.target)) close(); }, true);
  win.addEventListener('keydown', (e) => { if (isOpen && e.key === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);
  el.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    close,
    open(x, y, body, autopilotActive) {
      const title = doc.createElement('div');
      title.textContent = body.name;
      const buttons = menuItems(autopilotActive).map((item) => {
        const b = doc.createElement('button');
        b.textContent = item.key ? `${item.label}  (${item.key})` : item.label;
        b.addEventListener('click', () => { close(); onChoose(item.action, body.id); });
        return b;
      });
      el.replaceChildren(title, ...buttons);
      el.style.display = 'block';
      isOpen = true;
      // At the cursor, nudged back inside the window near an edge
      el.style.left = Math.max(0, Math.min(x, win.innerWidth - el.offsetWidth)) + 'px';
      el.style.top = Math.max(0, Math.min(y, win.innerHeight - el.offsetHeight)) + 'px';
    },
  };
}
