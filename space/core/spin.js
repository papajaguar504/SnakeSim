// How each body turns. Its own seeded stream, so the frozen system generator is untouched. Sources: docs/vault/Spin-and-Tilt.md.
import { rng, deriveSeed } from './rng.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const GIANTS = ['gas', 'icegiant'];
const EARTH_RADIUS_M = 6.371e6, EARTH_GM = 3.986e14;   // metres, and m^3/s^2

// A planet this close keeps one face to its star.
export const locksToStar = (au, starMass, c) => au < c.SPIN_LOCK_AU * Math.cbrt(starMass);

// period: seconds for one turn. tilt: lean of the axis from upright on its orbit, radians (over 90 degrees turns backwards).
// node: which way it leans. phase: where the turn stood at world time 0. locked: keeps one face to what it orbits.
export function spinOf(seed, id, kind, def, starMass, c) {
  // Moons are locked to their planet, as the large moons of the Solar System are; so are planets close to their star
  if (kind === 'moon' || locksToStar(def.au, starMass, c)) {
    return { locked: true, period: def.period, tilt: 0, node: 0, phase: def.phase - def.node + Math.PI };   // local +x faces inward
  }
  const rand = rng(deriveSeed(seed, `spin ${id}`)), giant = GIANTS.includes(def.type);
  const [lo, hi] = giant ? c.GIANT_DAY_HOURS : c.ROCKY_DAY_HOURS;
  const period = (lo + rand() * (hi - lo)) * 3600;
  // Rocky worlds: any direction equally likely (giant impacts). Giants: a modest lean.
  const tilt = giant ? rand() * c.GIANT_TILT_MAX * RAD : Math.acos(1 - 2 * rand());
  return { locked: false, period, tilt, node: rand() * TAU, phase: rand() * TAU };
}

// How much spin squashes a giant: 0 for a ball, 0.06 means the poles are 6 % closer to the centre than the equator is wide.
// Spin's pull at the equator against gravity, q = w^2 R^3 / GM, times a factor fitted to the giants of the Solar System.
export function flattening(def, spin, c) {
  if (!GIANTS.includes(def.type)) return 0;   // rocky worlds: too little to see
  const w = TAU / spin.period, r = def.radiusE * EARTH_RADIUS_M;
  return Math.min(c.FLATTEN_MAX, c.FLATTEN_PER_Q * w * w * r ** 3 / (EARTH_GM * def.massE));
}

// How far it has turned at world time t, radians, in the same sense as the orbits.
export function spinAngle(spin, t) { return (spin.phase + TAU * ((t / spin.period) % 1)) % TAU; }
