// What exists in the current star system, as plain data. The renderer draws it; nothing here knows about three.js.
import { generateSystem, planetAt } from './system.js';

export function createWorld(seed, cfg) {
  const system = generateSystem(seed, cfg);
  const bodies = [{ id: 0, kind: 'star', name: `${system.star.type}-type star`, radius: system.star.radius, color: system.star.color, x: 0, y: 0, z: 0, prev: { x: 0, y: 0, z: 0 } }];
  for (const p of system.planets) bodies.push({ id: p.id, kind: 'planet', name: p.name, radius: p.radius, color: p.color, def: p, x: 0, y: 0, z: 0, prev: { x: 0, y: 0, z: 0 } });
  const world = { system, bodies };
  placeBodies(world, 0);
  return world;
}

// Velocity of a body in units per world-second (the star is still). Used to match speed with a planet.
export function bodyVelocity(body, t, out = { x: 0, y: 0, z: 0 }) {
  if (body.kind !== 'planet') { out.x = out.y = out.z = 0; return out; }
  const a = planetAt(body.def, t, { x: 0, y: 0, z: 0 }), b = planetAt(body.def, t + 1, { x: 0, y: 0, z: 0 });
  out.x = b.x - a.x; out.y = b.y - a.y; out.z = b.z - a.z;
  return out;
}

// Move every planet to its position at world time t. Keeps the previous position for smooth drawing.
export function advanceBodies(world, t) {
  for (const b of world.bodies) {
    if (b.kind !== 'planet') continue;
    b.prev.x = b.x; b.prev.y = b.y; b.prev.z = b.z;
    planetAt(b.def, t, b);
  }
}

// Same, but with no interpolation (first placement, or a jump in time).
export function placeBodies(world, t) {
  advanceBodies(world, t);
  for (const b of world.bodies) { b.prev.x = b.x; b.prev.y = b.y; b.prev.z = b.z; }
}
