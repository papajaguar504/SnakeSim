// The system map: a top-down console over the flight view. It reads the sim and reports orders; it never changes it.
// Screen right is world +x, screen down is world +z (the system seen from above, not mirrored).
import { VIEW } from '../core/config.js';
import { orbitPosition } from '../core/system.js';
import { heading } from '../core/sim.js';
import { bodyDetails, fmtDistance } from '../core/science.js';
import { menuItems } from './menu.js';

// The whole system, star in the middle.
export function fitView(bodies, w, h) {
  const far = Math.max(...bodies.filter((b) => b.def && b.kind !== 'moon').map((b) => b.def.a));
  return { cx: 0, cz: 0, scale: (Math.min(w, h) / 2) * VIEW.MAP_FIT / far };   // scale: pixels per world unit
}

export function toScreen(view, w, h, x, z) { return [w / 2 + (x - view.cx) * view.scale, h / 2 + (z - view.cz) * view.scale]; }

// Zoom keeping the point under the pointer where it is.
export function zoomAt(view, w, h, sx, sy, factor, min, max) {
  const scale = Math.min(max, Math.max(min, view.scale * factor));
  const x = view.cx + (sx - w / 2) / view.scale, z = view.cz + (sy - h / 2) / view.scale;
  return { cx: x - (sx - w / 2) / scale, cz: z - (sy - h / 2) / scale, scale };
}

// A moon is drawn once its orbit is big enough on screen to stand clear of its planet.
export function visibleBodies(bodies, view) { return bodies.filter((b) => b.kind !== 'moon' || b.def.a * view.scale >= VIEW.MAP_MOON_MIN_PX); }

// True size, but never smaller than a dot that can be seen.
export function dotRadius(body, scale) { return Math.max(VIEW.MAP_DOT[body.kind], body.radius * scale); }

export function pickBody(bodies, view, w, h, sx, sy) {
  let best = null, bestD = Infinity;
  for (const b of visibleBodies(bodies, view)) {
    const [x, y] = toScreen(view, w, h, b.x, b.z), d = Math.hypot(x - sx, y - sy);
    if (d <= Math.max(VIEW.MAP_PICK_PX, dotRadius(b, view.scale)) && d < bestD) { best = b; bestD = d; }
  }
  return best ? best.id : null;
}

// Screen points along an orbit, taken from the same maths that moves the body (so it sits on its line at any zoom).
// Pieces on screen are split until they look round; pieces off screen are left coarse.
export function orbitPath(def, centre, view, w, h) {
  const at = (th) => { const p = orbitPosition(def, th); return toScreen(view, w, h, centre.x + p.x, centre.z + p.z); };
  const out = [at(0)];
  const piece = (t0, p0, t1, p1, depth) => {
    const tm = (t0 + t1) / 2, pm = at(tm), reach = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const onScreen = pm[0] > -reach && pm[0] < w + reach && pm[1] > -reach && pm[1] < h + reach;
    const bend = Math.hypot(pm[0] - (p0[0] + p1[0]) / 2, pm[1] - (p0[1] + p1[1]) / 2);
    if (onScreen && bend > 0.5 && depth < 24) { piece(t0, p0, tm, pm, depth + 1); piece(tm, pm, t1, p1, depth + 1); } else out.push(p1);
  };
  for (let i = 0; i < 32; i++) {
    const t0 = (i / 32) * 2 * Math.PI, t1 = ((i + 1) / 32) * 2 * Math.PI;
    piece(t0, out[out.length - 1], t1, at(t1), 0);
  }
  return out;
}

// Opening and leaving the map: flying controls rest while it is up, and the system list comes back as it was.
export function mapSwitch({ map, controls, list, menu, details }) {
  let listWasOpen = false;
  return (sim) => {
    if (map.isOpen()) {
      map.close(); controls.setConsole(false);
      if (listWasOpen) list.toggle();
      return;
    }
    listWasOpen = list.isOpen();
    list.close(); menu.close(); details.close();
    controls.setConsole(true); map.open(sim);
  };
}

export function createMap(parent, { onSelect, onOrder }, doc = document, win = window) {
  const el = doc.createElement('div'), canvas = doc.createElement('canvas'), panel = doc.createElement('div');
  el.id = 'map'; panel.id = 'mappanel';
  el.style.display = 'none'; panel.style.display = 'none';
  el.append(canvas, panel);
  parent.appendChild(el);
  let isOpen = false, view = null, sim = null, drag = null, shown = '', rangeLine = null;

  const size = () => [win.innerWidth, win.innerHeight];
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, moved: false, left: e.button === 0 };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || !view) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
    drag.moved = true;
    if (drag.left) view = { ...view, cx: view.cx - (e.clientX - drag.lastX) / view.scale, cz: view.cz - (e.clientY - drag.lastY) / view.scale };
    drag.lastX = e.clientX; drag.lastY = e.clientY;
  });
  canvas.addEventListener('pointerup', (e) => {
    // A click that barely moved (either button) selects
    if (drag && !drag.moved && view) {
      const id = pickBody(sim.world.bodies, view, ...size(), e.clientX, e.clientY);
      if (id !== null) onSelect(id);
    }
    drag = null;
  });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (!view) return;
    const [w, h] = size(), dy = e.deltaY * (e.deltaMode === 1 ? 33 : 1);
    view = zoomAt(view, w, h, e.clientX, e.clientY, Math.exp(-dy * VIEW.MAP_ZOOM_SENS), fitView(sim.world.bodies, w, h).scale / 2, VIEW.MAP_MAX_SCALE);
  }, { passive: false });

  function draw() {
    const [w, h] = size(), dpr = win.devicePixelRatio || 1;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    view ||= fitView(sim.world.bodies, w, h);
    const bodies = visibleBodies(sim.world.bodies, view);
    const screen = (o) => toScreen(view, w, h, o.x, o.z);
    const circle = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); };

    g.lineWidth = 1;
    for (const b of bodies) {
      if (!b.def) continue;
      g.strokeStyle = b.kind === 'moon' ? '#66aaccaa' : '#3aaaaa88';
      g.beginPath();
      orbitPath(b.def, sim.world.bodies[b.parent], view, w, h).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    }

    const dest = sim.autopilot ? sim.world.bodies[sim.autopilot.target] : null;
    const [sx, sy] = screen(sim.ship);
    if (dest) {
      g.strokeStyle = '#4cdd66'; g.setLineDash([6, 5]);
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(...screen(dest)); g.stroke();
      g.setLineDash([]);
    }

    g.font = '12px monospace'; g.textBaseline = 'middle';
    for (const b of bodies) {
      const [x, y] = screen(b), r = dotRadius(b, view.scale);
      g.fillStyle = '#' + b.color.toString(16).padStart(6, '0');
      circle(x, y, r); g.fill();
      if (dest === b) { g.strokeStyle = '#4cdd66'; g.lineWidth = 3; circle(x, y, r + 4); g.stroke(); }
      if (sim.target === b.id) { g.strokeStyle = '#ffcc44'; g.lineWidth = 2; circle(x, y, r + 8); g.stroke(); }
      g.lineWidth = 1;
    }

    // Names, the most wanted first: one that would cover another is left off until zooming spreads them out
    const taken = [], rank = (b) => (b.id === sim.target ? 0 : b === dest ? 1 : b.kind === 'star' ? 2 : b.kind === 'planet' ? 3 : 4);
    for (const b of [...bodies].sort((p, q) => rank(p) - rank(q))) {
      const [x, y] = screen(b), left = x + Math.min(dotRadius(b, view.scale), 60) + 11, right = left + g.measureText(b.name).width;
      if (taken.some((t) => left < t.right && right > t.left && Math.abs(y - t.y) < 13)) continue;
      taken.push({ left, right, y });
      g.fillStyle = b.id === sim.target ? '#ffcc44' : '#9fe';
      g.fillText(b.name, left, y);
    }

    // The ship: an open arrowhead pointing where the nose does, so a body under it still shows
    const f = heading(sim.ship.yaw, sim.ship.pitch), a = Math.atan2(f.z, f.x);
    g.save();
    g.translate(sx, sy); g.rotate(a);
    g.strokeStyle = '#fff'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(13, 0); g.lineTo(-9, 8); g.lineTo(-5, 0); g.lineTo(-9, -8); g.closePath(); g.stroke();
    g.restore();
    g.fillStyle = '#fff'; g.textAlign = 'right';
    g.fillText('You', sx - 14, sy);
    g.textAlign = 'left';
  }

  // The console for the selected body. Rebuilt only when what it offers changes, so a click is never lost.
  function side() {
    const body = sim.target === null ? null : sim.world.bodies[sim.target];
    const key = body ? `${body.id} ${!!sim.autopilot} ${sim.warping}` : '';
    if (key !== shown) {
      shown = key;
      panel.style.display = body ? 'block' : 'none';
      if (body) {
        const line = (tag, text) => { const n = doc.createElement(tag); n.textContent = text; return n; };
        const orders = menuItems(body, !!sim.autopilot, sim.cfg, sim.warping).filter((i) => i.action !== 'details').map((item) => {
          const b = line('button', item.key ? `${item.label}  (${item.key})` : item.label);
          // blur: a focused button would be "pressed" again by Space
          b.addEventListener('click', () => { b.blur(); onOrder(item.action, body.id, item.ring); });
          return b;
        });
        rangeLine = line('p', '');
        panel.replaceChildren(line('h2', body.name), ...orders, rangeLine, ...bodyDetails(body, sim.world, sim.cfg).map(([l, v]) => line('p', `${l}: ${v}`)));
      }
    }
    if (body) {
      const s = sim.ship, range = Math.max(0, Math.hypot(body.x - s.x, body.y - s.y, body.z - s.z) - body.radius);
      rangeLine.textContent = `Range: ${fmtDistance(range, sim.cfg.UNITS_PER_AU)}`;
    }
  }

  return {
    isOpen: () => isOpen,
    open(s) { sim = s; view = null; shown = null; drag = null; isOpen = true; el.style.display = 'block'; },
    close() { isOpen = false; drag = null; el.style.display = 'none'; },
    reset() { view = null; },   // back to the whole system
    update(s) { if (!isOpen) return; sim = s; draw(); side(); },
  };
}
