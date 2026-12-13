// How each body turns. Its own seeded stream, so the frozen system generator is untouched. Sources: docs/vault/Spin-and-Tilt.md.
import { rng, deriveSeed } from './rng.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const GIANTS = ['gas', 'icegiant'];

// period: seconds for one turn. tilt: lean of the axis from upright on its orbit, radians (over 90 degrees turns backwards).
// node: which way it leans. phase: where the turn stood at world time 0. locked: keeps one face to what it orbits.
export function spinOf(seed, id, kind, def, starMass, c) {
  // Moons are locked to their planet, as the large moons of the Solar System are; so are planets close to their star
  if (kind === 'moon' || def.au < c.SPIN_LOCK_AU * Math.cbrt(starMass)) {
    return { locked: true, period: def.period, tilt: 0, node: 0, phase: def.phase - def.node + Math.PI };   // local +x faces inward
  }
  const rand = rng(deriveSeed(seed, `spin ${id}`)), giant = GIANTS.includes(def.type);
  const [lo, hi] = giant ? c.GIANT_DAY_HOURS : c.ROCKY_DAY_HOURS;
  const period = (lo + rand() * (hi - lo)) * 3600;
  // Rocky worlds: any direction equally likely (giant impacts). Giants: a modest lean.
  const tilt = giant ? rand() * c.GIANT_TILT_MAX * RAD : Math.acos(1 - 2 * rand());
  return { locked: false, period, tilt, node: rand() * TAU, phase: rand() * TAU };
}

// How far it has turned at world time t, radians, in the same sense as the orbits.
export function spinAngle(spin, t) { return (spin.phase + TAU * ((t / spin.period) % 1)) % TAU; }
