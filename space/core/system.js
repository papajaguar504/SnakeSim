// A star system as plain data, generated from a seed. Nothing here knows about drawing.
// Bump GENERATOR_VERSION whenever the generator changes, so old saves can keep the old result.
import { rng, deriveSeed } from './rng.js';

export const GENERATOR_VERSION = 1;

const STAR_TYPES = [
  { type: 'M', name: 'Red dwarf',     color: 0xff8a5c, radius: 2200, lum: 0.5, weight: 4 },
  { type: 'K', name: 'Orange dwarf',  color: 0xffb36b, radius: 3000, lum: 0.8, weight: 3 },
  { type: 'G', name: 'Yellow dwarf',  color: 0xfff0a8, radius: 4000, lum: 1.0, weight: 3 },
  { type: 'F', name: 'Yellow-white',  color: 0xfff8e0, radius: 5000, lum: 1.3, weight: 2 },
  { type: 'A', name: 'White star',    color: 0xcfe0ff, radius: 6000, lum: 1.8, weight: 1 },
];
const PLANET_COLORS = [0xc86a3a, 0x3a8fc8, 0x7ac83a, 0xc8b33a, 0x9a5ac8, 0x3ac8a8, 0xc83a6a, 0x888888];

export function generateSystem(seed, cfg) {
  const rand = rng(deriveSeed(seed, `system/v${GENERATOR_VERSION}`));
  let pick = rand() * STAR_TYPES.reduce((n, s) => n + s.weight, 0), star = STAR_TYPES[0];
  for (const s of STAR_TYPES) { if (pick < s.weight) { star = s; break; } pick -= s.weight; }

  const planets = [];
  let a = 24000 + rand() * 8000;
  while (planets.length < PLANET_COLORS.length && a <= cfg.R * cfg.ORBIT_MAX_FRAC) {
    const i = planets.length, gas = a > 70000;
    planets.push({
      id: i + 1, kind: 'planet', name: `Planet ${i + 1}`, gas,
      radius: gas ? 700 + rand() * 700 : 250 + rand() * 500,
      color: PLANET_COLORS[i],
      a,                                                          // orbit radius
      period: cfg.ORBIT_T0 * Math.pow(a / cfg.ORBIT_A0, 1.5),     // seconds
      phase: rand() * Math.PI * 2,                                // starting angle
      incl: (rand() - 0.5) * 0.3,                                 // tilt of the orbit plane
      node: rand() * Math.PI * 2,                                 // direction of the tilt
    });
    a *= 1.3 + rand() * 0.15;
  }
  return { seed, version: GENERATOR_VERSION, star: { ...star }, planets };
}

// Point on a planet's circular orbit at angle theta (relative to the star at the origin).
export function orbitPosition(p, theta, out = { x: 0, y: 0, z: 0 }) {
  const lx = p.a * Math.cos(theta), lz = p.a * Math.sin(theta);   // flat orbit
  const y = -lz * Math.sin(p.incl), z = lz * Math.cos(p.incl);     // tilt about x
  const cn = Math.cos(p.node), sn = Math.sin(p.node);              // turn about y
  out.x = lx * cn + z * sn; out.y = y; out.z = -lx * sn + z * cn;
  return out;
}

// Where a planet is at world time t. Planets are on rails: position is a function of time only.
export function planetAt(p, t, out) {
  return orbitPosition(p, p.phase + (2 * Math.PI * t) / p.period, out);
}
