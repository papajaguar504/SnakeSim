// A star system as plain data, generated from a seed. Nothing here knows about drawing.
// Bump GENERATOR_VERSION whenever the generator changes, so old saves can keep the old result.
// Version 2 (2026-12-12): real stars and true proportions (scale B). The science and every simplification are in
// docs/vault/Planet-Types.md and docs/vault/Scale-Options.md. Version 1 was dropped: no saves existed.
import { rng, deriveSeed } from './rng.js';
import { STARS, zones, equilibriumTemp, gm, SUN_RADIUS_AU, EARTH_RADIUS_AU, EARTH_PER_SUN, YEAR_S } from './science.js';
import { TYPES, BY_STAR } from './planets.js';

export const GENERATOR_VERSION = 2;   // orbit tilts changed in place 2026-12-13, before any saves existed

const LETTERS = 'abcdefgh';
const TAU = Math.PI * 2;

function weighted(rand, weights) {
  const entries = Object.entries(weights);
  let pick = rand() * entries.reduce((n, [, w]) => n + w, 0);
  for (const [key, w] of entries) { if (pick < w) return key; pick -= w; }
  return entries[0][0];
}

// What kind of world forms at this distance (AU).
function worldType(rand, au, star, z) {
  if (equilibriumTemp(au, star.lum) > 700) return 'lava';
  if (au < 0.7 * z.hzIn) return au > 0.5 * z.hzIn && rand() < 0.3 ? 'toxic' : 'barren';
  if (au < z.hzIn) return rand() < 0.6 ? 'toxic' : 'barren';
  if (au <= z.hzOut) {
    const w = { ...BY_STAR[star.type].hz };
    if (au > (z.hzIn + z.hzOut) / 2) w.jungle = 0;   // jungles on the warm side only
    return weighted(rand, w);
  }
  if (au < z.snow) return au < 1.3 * z.hzOut && rand() < 0.5 ? 'desert' : 'barren';
  return 'ice';
}

// Radius (Earths) and mass (Earths). Rocky mass follows radius^3.7 (Zeng et al. 2016, approximately R = M^0.27).
function sizeAndMass(rand, type) {
  const between = (lo, hi) => lo + rand() * (hi - lo);
  if (type === 'gas') return { radiusE: between(9, 12.5), massE: 60 * Math.pow(15, rand()) };
  if (type === 'icegiant') { const radiusE = between(3.5, 4.5); return { radiusE, massE: 17 * (radiusE / 3.9) ** 2 }; }
  const ranges = { lava: [0.4, 1.5], barren: [0.3, 1.2], toxic: [0.8, 1.6], desert: [0.4, 1.2], temperate: [0.8, 1.6],
    jungle: [0.9, 1.8], ocean: [1, 2.5], utopia: [1, 1.5], ice: [0.3, 1.2] };
  const radiusE = between(...ranges[type]);
  const massE = type === 'ocean' ? 0.7 * radiusE ** 3 : type === 'ice' ? 0.45 * radiusE ** 3 : radiusE ** 3.7;
  return { radiusE, massE };
}

// roll: 0 to 1. A calm orbit's tilt follows a Rayleigh curve (most near the usual value, none past the upper end).
function orbitTilt(roll, p, { disturbed, few, z }, cfg) {
  const RAD = Math.PI / 180;
  if (disturbed) { const [lo, hi] = cfg.TILT_DISTURBED; return (lo + roll * (hi - lo)) * RAD; }
  const distantGiant = p.type === 'gas' && p.au >= z.snow;
  const [usual, max] = few || distantGiant ? cfg.TILT_LOOSE : cfg.TILT_CROWDED;
  const reach = 1 - Math.exp(-(max * max) / (2 * usual * usual));
  return usual * Math.sqrt(-2 * Math.log(1 - roll * reach)) * RAD;
}

// Moons, kept only inside about half the planet's Hill sphere, where an orbit stays stable (Domingos et al. 2006).
function makeMoons(rand, p, star, z, cfg) {
  const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
  const between = (lo, hi) => lo + rand() * (hi - lo);
  let count = 0, first = [10, 20], ratio = [1.5, 1.9], size = [0.02, 0.06];
  if (p.type === 'gas') { count = int(3, 6); first = [7.5, 10]; ratio = [1.5, 1.8]; size = [0.12, 0.41]; }
  else if (p.type === 'icegiant') { count = int(2, 5); first = [7.5, 11]; ratio = [1.4, 1.9]; size = [0.04, 0.2]; }
  else if (p.type === 'utopia') { count = int(1, 2); first = [20, 30]; size = [0.15, 0.3]; }
  else if (['temperate', 'jungle', 'ocean'].includes(p.type)) { count = rand() < 0.35 ? 1 : 0; first = [25, 60]; size = [0.15, 0.3]; }
  else if (p.type === 'desert') count = rand() < 0.3 ? int(1, 2) : 0;
  else if (p.type === 'barren' || p.type === 'ice') count = rand() < 0.2 ? 1 : 0;
  const hill = p.a * Math.cbrt(p.massE * EARTH_PER_SUN / (3 * star.mass));
  const planetGm = gm(p.massE * EARTH_PER_SUN, cfg.UNITS_PER_AU);
  const moons = [];
  let radii = between(...first);
  for (let i = 0; i < count; i++) {
    const a = radii * p.radius;
    if (a > 0.45 * hill) break;
    let type = p.au > z.snow ? 'ice' : 'barren';
    if (p.type === 'gas' && i === 0 && rand() < 0.25) type = 'lava';   // tidally heated, like Io
    const radiusE = Math.min(between(...size), p.radiusE * 0.3);
    moons.push({
      name: `${p.name} ${LETTERS[i]}`, type, radiusE, massE: radiusE ** 3 * (type === 'ice' ? 0.45 : 0.9),
      radius: radiusE * EARTH_RADIUS_AU * cfg.UNITS_PER_AU, color: TYPES[type].color,
      a, period: TAU * Math.sqrt(a ** 3 / planetGm), phase: rand() * TAU, incl: (rand() - 0.5) * 0.06, node: rand() * TAU,
    });
    radii *= between(...ratio);
  }
  return moons;
}

export function generateSystem(seed, cfg) {
  const rand = rng(deriveSeed(seed, `system/v${GENERATOR_VERSION}`));
  const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
  const type = weighted(rand, Object.fromEntries(Object.entries(STARS).map(([k, s]) => [k, s.weight])));
  const star = { type, ...STARS[type] };
  const z = zones(star), rules = BY_STAR[type], U = cfg.UNITS_PER_AU;
  const starRadius = star.radius * SUN_RADIUS_AU * U;

  const target = int(...rules.planets);
  const giants = rand() < rules.giants ? [...Array(int(1, 2)).fill('gas'), ...Array(int(0, 2)).fill('icegiant')] : [];
  const hotJupiter = rand() < 0.01;

  const planets = [];
  let belt = null, slotBelt = false;
  let au = Math.max((0.08 + rand() * 0.2) * Math.sqrt(star.lum), 4 * star.radius * SUN_RADIUS_AU);
  const add = (planetType) => {
    const { radiusE, massE } = sizeAndMass(rand, planetType);
    const p = {
      id: planets.length + 1, kind: 'planet', type: planetType, name: `Planet ${planets.length + 1}`,
      au, a: au * U, radiusE, massE, radius: radiusE * EARTH_RADIUS_AU * U, color: TYPES[planetType].color,
      period: YEAR_S * Math.sqrt(au ** 3 / star.mass), phase: rand() * TAU, incl: rand(), node: rand() * TAU,   // incl: see below
    };
    p.moons = hotJupiter && planets.length === 0 ? [] : makeMoons(rand, p, star, z, cfg);
    planets.push(p);
    au *= 1.4 + rand() * 0.7;
  };

  if (hotJupiter) { add('gas'); au = Math.max(au * 3, 0.1 * Math.sqrt(star.lum)); }
  const limit = 35 * star.mass;
  const pending = [...giants];
  const wantMore = () => planets.length < 10 && (planets.length < target || pending.length > 0);
  while (au < limit && (wantMore() || !slotBelt)) {
    if (au >= z.snow && !slotBelt) {   // the first slot past the snow line: where an asteroid belt can survive
      slotBelt = true;
      if (pending.length || rand() < 0.8) {   // most systems have a belt (Commander)
        belt = { inner: au * 0.85 * U, outer: au * 1.2 * U, mid: au * U };
        au *= 1.8;
        continue;
      }
    }
    if (!wantMore()) { if (au >= z.snow) break; au = z.snow; continue; }   // all planets placed: only the belt is left
    if (au >= z.snow) add(pending.shift() || (rand() < 0.3 ? 'icegiant' : 'ice'));
    else if (planets.length < target - pending.length) add(worldType(rand, au, star, z));
    else au = z.snow;   // inner system is full: jump out to where the giants form
  }

  // How far each orbit is tipped out of the system's plane (docs/vault/Orbit-Tilts.md). Which case a planet is in is only
  // known once all are placed, so the number drawn for it above is turned into an angle here.
  const disturbed = rng(deriveSeed(seed, 'tilts'))() < cfg.TILT_DISTURBED_SHARE;
  for (const p of planets) p.incl = orbitTilt(p.incl, p, { disturbed, few: planets.length <= cfg.TILT_FEW_PLANETS, z }, cfg);

  let asteroid = null;
  if (belt) {   // the largest body in the belt, about the size of Ceres (470 km)
    const radiusE = 0.074;
    asteroid = { name: 'Largest asteroid', type: 'asteroid', radiusE, massE: 1.6e-4, radius: radiusE * EARTH_RADIUS_AU * U,
      color: TYPES.asteroid.color, au: belt.mid / U, a: belt.mid, period: YEAR_S * Math.sqrt((belt.mid / U) ** 3 / star.mass),
      phase: rand() * TAU, incl: (rand() - 0.5) * 0.06, node: rand() * TAU };
  }
  return { seed, version: GENERATOR_VERSION, star: { ...star, radiusSuns: star.radius, radius: starRadius }, planets, belt, asteroid };
}

// Tip a point over with a planet's axis: by `tilt` about the level line that points toward `node`.
// Moons carry these (world.js): a giant's circle over its equator, as Saturn's do, and all follow their planet's orbit.
function leanOver(v, { tilt, node }) {
  const c = Math.cos(tilt), s = Math.sin(tilt), kx = Math.cos(node), kz = Math.sin(node);
  const along = (kx * v.x + kz * v.z) * (1 - c), { x, y, z } = v;
  v.x = x * c - kz * y * s + kx * along;
  v.y = y * c + (kz * x - kx * z) * s;
  v.z = z * c + kx * y * s + kz * along;
}

// Point on a circular orbit at angle theta, relative to what it orbits (the star, or a moon's planet).
export function orbitPosition(p, theta, out = { x: 0, y: 0, z: 0 }) {
  const lx = p.a * Math.cos(theta), lz = p.a * Math.sin(theta);   // flat orbit
  const y = -lz * Math.sin(p.incl), z = lz * Math.cos(p.incl);     // tilt about x
  const cn = Math.cos(p.node), sn = Math.sin(p.node);              // turn about y
  out.x = lx * cn + z * sn; out.y = y; out.z = -lx * sn + z * cn;
  if (p.lean) leanOver(out, p.lean);   // a moon: over to its giant's equator...
  if (p.base) leanOver(out, p.base);   // ...and into the plane of its planet's orbit
  return out;
}

// Where it is on that orbit at world time t. Everything is on rails: position is a function of time only.
export function planetAt(p, t, out) {
  return orbitPosition(p, p.phase + (TAU * t) / p.period, out);
}
