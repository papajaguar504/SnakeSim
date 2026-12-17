// Genesis: the one system in the galaxy with a Sun-like star and three large Utopia worlds (docs/vault/Generation-Rules.md,
// "Galaxy"). Invented, a departure from the science rule (Commander, 2026-12-16). generateSystem is not touched: this takes an
// ordinary single G-star system from a derived seed, keeps the planets outside the habitable zone, and puts three Utopia worlds
// in the zone. Everything else follows the usual rules. Pure and deterministic.
import { CONFIG } from './config.js';
import { rng, deriveSeed } from './rng.js';
import { STARS, zones, EARTH_RADIUS_AU, EARTH_PER_SUN, YEAR_S } from './science.js';
import { TYPES, BY_STAR } from './planets.js';
import { GIANTS, locksToStar } from './spin.js';
import { generateSystem, makeMoons } from './system.js';

const TAU = Math.PI * 2;
const LETTERS = 'abcdefgh';

// Mutual Hill radii between two planets: the same measure the generator spaces planets by.
function hillGap(a, b, star) {
  const hill = Math.cbrt((a.massE + b.massE) * EARTH_PER_SUN / (3 * star.mass));
  return 2 * Math.abs(a.au - b.au) / (a.au + b.au) / hill;
}
const minGap = (a, b, cfg) => (GIANTS.includes(a.type) || GIANTS.includes(b.type) ? cfg.SPACING_GIANT : cfg.SPACING_SMALL).min;

// The three Utopia worlds: independent of whichever system supplies the rest.
function utopiaWorlds(seed, cfg) {
  const G = cfg.GENESIS, star = { type: 'G', ...STARS.G }, z = zones(star), rand = rng(deriveSeed(seed, 'genesis/utopia'));
  const [lo, hi] = [z.hzIn * G.edge[0], z.hzOut * G.edge[1]];
  const [usual, max] = cfg.TILT_CROWDED, reach = 1 - Math.exp(-(max * max) / (2 * usual * usual));
  const worlds = [];
  for (let i = 0; i < G.worlds; i++) {
    const au = lo * (hi / lo) ** (i / (G.worlds - 1));
    const radiusE = G.radiusE[0] + rand() * (G.radiusE[1] - G.radiusE[0]);
    const p = {
      kind: 'planet', type: 'utopia', au, a: au * cfg.UNITS_PER_AU, radiusE, massE: radiusE ** 3.7,   // rock: mass follows radius^3.7, as for every Utopia
      radius: radiusE * EARTH_RADIUS_AU * cfg.UNITS_PER_AU, color: TYPES.utopia.color,
      period: YEAR_S * Math.sqrt(au ** 3 / star.mass), phase: rand() * TAU, incl: 0, node: rand() * TAU, name: `Planet ${i + 1}`,
    };
    p.incl = usual * Math.sqrt(-2 * Math.log(1 - rand() * reach)) * Math.PI / 180;   // a calm orbit's tilt, as orbitTilt in system.js
    p.moons = locksToStar(p.au, star.mass, cfg) ? [] : makeMoons(rand, p, star, z, cfg);
    p.rings = null;
    worlds.push(p);
  }
  for (let i = 1; i < worlds.length; i++) {
    if (hillGap(worlds[i - 1], worlds[i], star) < cfg.SPACING_SMALL.min) throw new Error('Genesis: the Utopia worlds are too close together');
  }
  return worlds;
}

// The Genesis system for this seed (the galaxy gives it its own seed). Not reproducible with generateSystem(seed) alone.
export function generateGenesis(seed, cfg = CONFIG) {
  const G = cfg.GENESIS, bad = new Set(G.exclude), utopias = utopiaWorlds(seed, cfg), first = utopias[0], last = utopias[utopias.length - 1];
  for (let t = 0; t < G.maxDonors; t++) {
    const sys = generateSystem(deriveSeed(seed, `genesis/donor/${t}`), cfg);
    if (sys.star.type !== 'G' || sys.companions.length || sys.planets.some((p) => bad.has(p.type))) continue;
    const z = zones(sys.star), star = sys.star;
    const inner = sys.planets.filter((p) => p.au < z.hzIn), outer = sys.planets.filter((p) => p.au > z.hzOut);   // the zone's own planets are replaced
    while (inner.length && hillGap(inner[inner.length - 1], first, star) < minGap(inner[inner.length - 1], first, cfg)) inner.pop();
    while (outer.length && hillGap(last, outer[0], star) < minGap(last, outer[0], cfg)) outer.shift();
    // The donor's asteroid belt is kept, so it must lie beyond the last Utopia world by the generator's own clearance.
    if (sys.belt && sys.belt.mid / cfg.UNITS_PER_AU < last.au * cfg.BELT_CLEAR) continue;
    const planets = [...inner, ...utopias.map((u) => ({ ...u })), ...outer];
    if (planets.length < BY_STAR.G.planets[0]) continue;
    planets.forEach((p, i) => {   // renumber in order from the star, with the moons' names following
      p.id = i + 1;
      p.name = `Planet ${i + 1}`;
      p.moons.forEach((m, j) => { m.name = `${p.name} ${LETTERS[j]}`; });
    });
    return { ...sys, seed, genesis: true, name: G.name, faction: null, planets };
  }
  throw new Error('Genesis: no ordinary system found for the rest of it');
}
