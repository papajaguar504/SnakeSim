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
