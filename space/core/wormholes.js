// The wormhole network: which of the galaxy's systems link to which (docs/vault/Generation-Rules.md, "Wormhole network"; Commander
// 2026-12-16). Invented: no wormhole has been observed. Two-way, connected, 1 to 6 links per system. Derived from the master seed on its
// own streams, so the galaxy itself is unchanged. Where a wormhole sits in its system, and locking, are not decided here. Pure.
import { CONFIG } from './config.js';
import { rng, deriveSeed } from './rng.js';
import { systemOf } from './galaxy.js';

// A set of numbers with O(1) add, remove and random pick.
function pool() {
  const items = [], at = new Map();
  return {
    get size() { return items.length; },
    has: (x) => at.has(x),
    add(x) { if (!at.has(x)) { at.set(x, items.length); items.push(x); } },
    remove(x) {
      const i = at.get(x);
      if (i === undefined) return;
      const last = items.pop();
      if (last !== x) { items[i] = last; at.set(last, i); }
      at.delete(x);
    },
    pick: (rand) => items[Math.floor(rand() * items.length)],
  };
}

// Each link is one wormhole in each of its two systems. Named by the smaller index first.
export const linkKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

// links[i]: the sorted indices of the systems that system i links to.
export function wormholeLinks(galaxy, cfg = CONFIG) {
  const W = cfg.WORMHOLES, n = galaxy.systems.length, master = galaxy.masterSeed;
  if (n < 2) throw new Error('wormholes: a network needs at least two systems');   // one system would have no link at all
  const pickDegree = rng(deriveSeed(master, 'links/degree'));
  const total = W.degreeWeights.reduce((x, w) => x + w, 0);
  const target = Array.from({ length: n }, () => {
    let r = pickDegree() * total;
    for (let k = 0; k < W.degreeWeights.length; k++) { if (r < W.degreeWeights[k]) return Math.min(W.maxLinks, Math.max(W.minLinks, k + 1)); r -= W.degreeWeights[k]; }
    return W.minLinks;
  });

  const adj = Array.from({ length: n }, () => new Set());
  const link = (a, b) => { adj[a].add(b); adj[b].add(a); };
  const order = Array.from({ length: n }, (_, i) => i), shuffle = rng(deriveSeed(master, 'links/order'));
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(shuffle() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }

  // A tree first, so the network is connected: each system links to an earlier one that still wants a link, else any with room.
  const wants = pool(), room = pool(), grow = rng(deriveSeed(master, 'links/tree'));
  const update = (x) => {
    if (adj[x].size < target[x]) wants.add(x); else wants.remove(x);
    if (adj[x].size < W.maxLinks) room.add(x); else room.remove(x);
  };
  update(order[0]);
  for (let k = 1; k < n; k++) {
    const x = order[k], to = wants.size ? wants.pick(grow) : room.pick(grow);
    link(x, to);
    update(to);
    update(x);
  }

  // Then pair what each system still wants, at random, skipping self-links and links that exist.
  const stubs = [], pairing = rng(deriveSeed(master, 'links/pair'));
  for (let x = 0; x < n; x++) for (let k = adj[x].size; k < target[x]; k++) stubs.push(x);
  while (stubs.length > 1) {
    const a = stubs.pop();
    for (let t = 0; t < W.pairAttempts; t++) {
      const j = Math.floor(pairing() * stubs.length), b = stubs[j];
      if (b === a || adj[a].has(b)) continue;
      link(a, b);
      stubs[j] = stubs[stubs.length - 1];
      stubs.pop();
      break;
    }
  }
  return { version: W.VERSION, links: adj.map((s) => [...s].sort((a, b) => a - b)) };
}

// A galaxy system ready to play: its record (Genesis included), its seed and its placed wormholes, for createSim.
export function loadSystem(galaxy, links, index, cfg = CONFIG) {
  const record = systemOf(galaxy, index, cfg);
  return { index, seed: galaxy.systems[index].seed, record, wormholes: placeWormholes(record, index, galaxy, links, cfg) };
}

// Where each of a system's wormholes sits (Generation-Rules.md, Wormholes). Fixed in the star's frame: they do not orbit. One per link of
// this system, in the order of its links. Past the outermost planet or the belt's outer edge (with no planet: 1 AU for each Sun of star
// mass), at least 45 degrees above or below the system's plane, spread round the star. Positions are in units. Pure.
export function placeWormholes(system, index, galaxy, links, cfg = CONFIG) {
  const W = cfg.WORMHOLES, U = cfg.UNITS_PER_AU, to = links.links[index], n = to.length;
  let outer = system.star.mass * W.noPlanetAuPerSun;
  if (system.planets.length) {
    outer = Math.max(...system.planets.map((p) => p.au));
    if (system.belt) outer = Math.max(outer, system.belt.outer / U);
  }
  const rand = rng(deriveSeed(galaxy.masterSeed, `wormhole/pos/${index}`)), TAU = Math.PI * 2, minElev = W.minElevationDeg * Math.PI / 180;
  const start = rand() * TAU;
  return to.map((other, k) => {
    const az = start + (k + (rand() - 0.5) * 0.5) * TAU / n;   // evenly spaced round the star, a little loose
    const elev = (minElev + rand() * (Math.PI / 2 - minElev)) * (rand() < 0.5 ? -1 : 1);   // above or below the plane
    const r = (outer + W.pastAu[0] + rand() * (W.pastAu[1] - W.pastAu[0])) * U;   // straight-line distance from the star
    return { key: linkKey(index, other), to: other, toName: galaxy.systems[other].name,
      x: r * Math.cos(elev) * Math.cos(az), y: r * Math.sin(elev), z: r * Math.cos(elev) * Math.sin(az), au: r / U };
  });
}
