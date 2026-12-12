// What exists in space, as plain data. The renderer draws it; nothing here knows about three.js.
import { rng, deriveSeed, randInSphere } from './rng.js';

const COLORS = [0xc86a3a, 0x3a8fc8, 0x7ac83a, 0xc8b33a, 0x9a5ac8, 0x3ac8a8, 0xc83a6a, 0x888888];

export function createWorld(seed, cfg) {
  const rand = rng(deriveSeed(seed, 'planets'));
  const bodies = [];
  for (let i = 0; i < COLORS.length; i++) {
    const radius = 300 + rand() * 600;
    const p = i === 0 ? { x: 4000, y: 500, z: -15000 } : randInSphere(rand, cfg.R * 0.85);   // body 0 placed close for testing
    bodies.push({ id: i, kind: 'planet', name: `Planet ${i + 1}`, radius, color: COLORS[i], x: p.x, y: p.y, z: p.z });
  }
  return { bodies };
}
