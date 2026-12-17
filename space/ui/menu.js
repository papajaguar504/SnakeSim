// The right-click menu on a planet or the star. Plain DOM: it reports the chosen action and never touches the sim.

import { CONFIG } from '../core/config.js';
import { orbitRange } from '../core/autopilot.js';
import { fmtDistance } from '../core/science.js';

const RINGS = [['low', 'Low', 'LEO'], ['medium', 'Medium', 'GPS'], ['high', 'High', 'GEO']];

// The entries to offer, with each ring's height above the surface. "Cancel autopilot" only while one is flying.
// busy: warping or jumping: no orders then, only Details.
export function menuItems(body, autopilotActive, cfg = CONFIG, busy = false) {
  if (busy) return [{ action: 'details', label: 'Details', key: '' }];   // warp is a direct shot: no orders
  const items = [{ action: 'warp', label: 'Warp to', key: '' }, { action: 'fly', label: 'Fly to', key: 'G' }];
  if (body.kind === 'wormhole') {   // no Orbit or Align: Warp to, Fly to, Jump to and Details
    items.push({ action: 'jump', label: `Jump to ${body.wormhole.toName}`, key: '' });
    items.push({ action: 'details', label: 'Details', key: '' });
    if (autopilotActive) items.push({ action: 'cancel', label: 'Cancel autopilot', key: '' });
    return items;
  }
  if (body.orbitMinKm) {   // a pulsar has one ring, whatever the rings would be
    items.push({ action: 'orbit', ring: 'medium', label: `Orbit: ${fmtDistance(orbitRange(body, cfg, 'medium'), cfg.UNITS_PER_AU)} up`, key: 'O' });
  } else for (const [ring, name, like] of RINGS) {
    items.push({ action: 'orbit', ring, label: `Orbit: ${name}, like ${like}, ${fmtDistance(orbitRange(body, cfg, ring), cfg.UNITS_PER_AU)} up`, key: ring === 'medium' ? 'O' : '' });
  }
  items.push({ action: 'align', label: 'Align to', key: '' });
  items.push({ action: 'details', label: 'Details', key: '' });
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
    open(x, y, body, autopilotActive, warping) {
      const title = doc.createElement('div');
      title.textContent = body.name;
      const buttons = menuItems(body, autopilotActive, CONFIG, warping).map((item) => {
        const b = doc.createElement('button');
        b.textContent = item.key ? `${item.label}  (${item.key})` : item.label;
        b.addEventListener('click', () => { close(); onChoose(item.action, body.id, item.ring); });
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
