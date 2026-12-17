// What exists in the current star system, as plain data. The renderer draws it; nothing here knows about three.js.
import { generateSystem, planetAt } from './system.js';
import { spinOf, flattening, GIANTS } from './spin.js';
import { AU_KM } from './science.js';

// The lean of an orbit's plane, in the form used for leaning things over: axial tilt and day are measured from it.
export const orbitPlane = (def) => ({ tilt: def.incl, node: -def.node });

// record: a system already built (Genesis cannot be rebuilt from its seed alone). wormholes: placed by placeWormholes (core/wormholes.js).
export function createWorld(seed, cfg, record = null, wormholes = []) {
  const system = record || generateSystem(seed, cfg);
  const at = () => ({ x: 0, y: 0, z: 0, prev: { x: 0, y: 0, z: 0 } });
  // A body's id is its place in this list. Order: star, planets, moons, asteroid, so parents always come first.
  const bodies = [{ id: 0, kind: 'star', type: 'star', name: system.star.name || `${system.star.type}-type star`, radius: system.star.radius, color: system.star.color, parent: null, ...(system.star.type === 'NS' ? { orbitMinKm: cfg.PULSAR_ORBIT_KM } : {}), ...at() }];
  const add = (kind, def, parent) => bodies.push({ id: bodies.length, kind, type: def.type, name: def.name, radius: def.radius, color: def.color, def, parent, ...at() });
  for (const p of system.planets) add('planet', p, 0);
  for (let i = 0; i < system.planets.length; i++) for (const m of system.planets[i].moons) add('moon', m, i + 1);
  if (system.asteroid) add('asteroid', system.asteroid, 0);
  for (const c of system.companions) add('star', c, 0);   // after these, so planet and moon ids stay where they were
  // A wormhole does not orbit: it has no `def` and stays where it is placed (Generation-Rules.md, Wormholes). `radius` is the lit installation.
  for (const w of wormholes) bodies.push({ id: bodies.length, kind: 'wormhole', type: 'wormhole', name: `Wormhole to ${w.toName}`, radius: cfg.WORMHOLES.installationKm * cfg.UNITS_PER_AU / AU_KM,
    color: cfg.WORMHOLES.color, parent: 0, wormhole: w, ...at(), x: w.x, y: w.y, z: w.z, prev: { x: w.x, y: w.y, z: w.z } });
  for (const o of bodies) {
    if (!o.def || o.kind === 'star') continue;   // a companion star has an orbit but no spin or flattening
    o.spin = spinOf(seed, o.id, o.kind, o.def, system.star.mass, cfg);
    const around = bodies[o.parent];   // planets come before their moons, so a planet's spin is already known
    if (o.kind === 'moon') {
      o.def.base = orbitPlane(around.def);
      if (GIANTS.includes(around.type)) o.def.lean = { tilt: around.spin.tilt, node: around.spin.node };
    }
    o.flat = flattening(o.def, o.spin, cfg);
    // The same volume, squashed: radius is now the equator's, so orbits, floors and collisions stay outside the planet
    o.radius *= Math.cbrt(1 / (1 - o.flat));
  }

  // Where a new game starts: a living world if there is one, else a planet with moons, else the first planet.
  const planets = bodies.filter((b) => b.kind === 'planet');
  const home = ['utopia', 'temperate', 'jungle', 'ocean'].map((t) => planets.find((b) => b.type === t)).find(Boolean)
    || planets.find((b) => b.def.moons.length) || planets[0] || bodies[0];   // a system with no planet: the star

  const world = { system, bodies, home: home.id };   // home is the star (id 0) only in a system with no planet
  placeBodies(world, 0);
  return world;
}

const a = { x: 0, y: 0, z: 0 }, b = { x: 0, y: 0, z: 0 };

// Velocity of a body in units per world-second (the star is still). A moon adds its planet's motion.
export function bodyVelocity(bodies, body, t, out = { x: 0, y: 0, z: 0 }) {
  out.x = out.y = out.z = 0;
  for (let o = body; o && o.def; o = bodies[o.parent]) {
    planetAt(o.def, t, a); planetAt(o.def, t + 1, b);
    out.x += b.x - a.x; out.y += b.y - a.y; out.z += b.z - a.z;
  }
  return out;
}

// Move everything to its position at world time t. Keeps the previous position for smooth drawing.
export function advanceBodies(world, t) {
  for (const o of world.bodies) {
    if (!o.def) continue;
    o.prev.x = o.x; o.prev.y = o.y; o.prev.z = o.z;
    planetAt(o.def, t, o);
    const p = world.bodies[o.parent];
    if (p.def) { o.x += p.x; o.y += p.y; o.z += p.z; }
  }
}

// Same, but with no interpolation (first placement, or a jump in time).
export function placeBodies(world, t) {
  advanceBodies(world, t);
  for (const o of world.bodies) { o.prev.x = o.x; o.prev.y = o.y; o.prev.z = o.z; }
}
