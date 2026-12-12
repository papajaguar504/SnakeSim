// The Details window: a title and label/value rows. Plain DOM; it never touches the sim.
export function createDetails(parent, doc = document, win = window) {
  const el = doc.createElement('div');
  el.id = 'details';
  el.style.display = 'none';
  parent.appendChild(el);
  let isOpen = false;
  const close = () => { isOpen = false; el.style.display = 'none'; };
  // Esc closes the window and does nothing else: the target stays selected.
  win.addEventListener('keydown', (e) => { if (isOpen && e.key === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);

  return {
    close,
    show(name, rows) {
      const title = doc.createElement('h2');
      title.textContent = name;
      const x = doc.createElement('button');
      x.textContent = 'Close (Esc)';
      x.addEventListener('click', close);
      const lines = rows.map(([label, value]) => {
        const line = doc.createElement('p');
        line.textContent = `${label}: ${value}`;
        return line;
      });
      el.replaceChildren(title, ...lines, x);
      el.style.display = 'block';
      isOpen = true;
    },
  };
}
