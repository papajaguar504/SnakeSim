// A star system as plain data, generated from a seed. Nothing here knows about drawing.
// Bump GENERATOR_VERSION whenever the generator changes, so old saves can keep the old result.
// Version 3 (2026-12-13): planet numbers, spacing, similar sizes and the published habitable zone, from
// docs/vault/Generation-Rules.md. The rest of the science is in docs/vault/Planet-Types.md and Scale-Options.md.
// Versions 1 and 2 were dropped: no saves existed.
import { rng, deriveSeed } from './rng.js';
import { STARS, zones, equilibriumTemp, gm, SUN_RADIUS_AU, EARTH_RADIUS_AU, EARTH_PER_SUN, YEAR_S, stableRadiusRound, stableRadiusOutside, combinedTeff } from './science.js';
import { TYPES, BY_STAR } from './planets.js';
import { GIANTS, locksToStar } from './spin.js';

export const GENERATOR_VERSION = 3;

const LETTERS = 'abcdefgh';
const TAU = Math.PI * 2;

function weighted(rand, weights) {
  const entries = Object.entries(weights);
  let pick = rand() * entries.reduce((n, [, w]) => n + w, 0);
  for (const [key, w] of entries) { if (pick < w) return key; pick -= w; }
  return entries[0][0];
}

// What kind of world forms at this distance (AU).
function worldType(rand, au, star, z, cfg) {
  if (star.type === 'NS') return weighted(rand, cfg.EVOLVED.neutronStar.kinds);
  if (star.type === 'WD') return au >= z.snow ? 'ice' : weighted(rand, cfg.EVOLVED.whiteDwarf.inner);
  if (star.type === 'RG') {
    const r = cfg.EVOLVED.redGiant;
    if (au < r.closeAu) return weighted(rand, r.close);
    if (au < r.barrenAu) return 'barren';
    if (au > z.hzOut) return 'ice';
    return weighted(rand, BY_STAR.RG.hz);
  }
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

// A number from a bell curve (middle 0, spread 1), made from two numbers between 0 and 1.
const bell = (u, v) => Math.sqrt(-2 * Math.log(1 - u)) * Math.cos(TAU * v);

// A separation (AU) for a pair of this total mass (Suns): drawn from the log-normal period curve of Raghavan et al. 2010 and kept
// inside the band by drawing again (CONFIG.MULTI). Circular orbit: Kepler's third law.
function separationAu(rand, totalMass, [lo, hi], { logPeriodDays: { mean, sd } }) {
  for (let i = 0; i < 400; i++) {
    const years = 10 ** (mean + sd * bell(rand(), rand())) / 365.25, au = (totalMass * years * years) ** (1 / 3);
    if (au >= lo && au <= hi) return au;
  }
  return lo * (hi / lo) ** rand();   // the curve missed the band 400 times: log-uniform in the band
}

const RADII = { lava: [0.4, 1.5], barren: [0.3, 1.2], toxic: [0.8, 1.6], desert: [0.4, 1.2], temperate: [0.8, 1.6],
  jungle: [0.9, 1.8], ocean: [1, 2.5], utopia: [1, 1.5], ice: [0.3, 1.2] };

// A gas giant's usual radius (Earths) for its mass (Earths): two power laws that meet at the bend.
function giantRadius(massE, { jupiterMassE, jupiterRadiusE, bendMassE, below, above }) {
  const atBend = jupiterRadiusE * (bendMassE / jupiterMassE) ** above;
  return atBend * (massE / bendMassE) ** (massE < bendMassE ? below : above);
}

// The mass (Earths) of a sub-Neptune of this radius (Earths): the fitted line of Chen & Kipping 2017, turned round.
export function subNeptuneMass(radiusE, { radiusConstant, massIndex }) {
  return (radiusE / radiusConstant) ** (1 / massIndex);
}

// The radius (Earths) of an iron world of this mass (Earths, 1 to 8) and core mass fraction (0.4 to 1): see CONFIG.IRON.
export function ironRadius(massE, cmf, { fitBase, fitSlope, fitIndex, cmfFitMax, pureIronRadiusE }) {
  const fit = (c) => (fitBase - fitSlope * c) * massE ** (1 / fitIndex);
  if (cmf <= cmfFitMax) return fit(cmf);
  let i = 0;
  while (i < pureIronRadiusE.length - 2 && massE > pureIronRadiusE[i + 1][0]) i++;
  const [m0, r0] = pureIronRadiusE[i], [m1, r1] = pureIronRadiusE[i + 1];
  const pure = r0 * (r1 / r0) ** (Math.log(massE / m0) / Math.log(m1 / m0));
  return fit(cmfFitMax) + (cmf - cmfFitMax) / (1 - cmfFitMax) * (pure - fit(cmfFitMax));
}

// Mean density in g/cm3 from radius and mass in Earths (Earth's mean density 5.51 g/cm3, general knowledge).
export function densityGcc(radiusE, massE) { return 5.51 * massE / radiusE ** 3; }

// Radius (Earths) and mass (Earths). Rocky mass follows radius^3.7 (Zeng et al. 2016, approximately R = M^0.27).
// A small planet takes after `from`, the radius of the small planet inside it (Weiss et al. 2018). A size past its
// type's limits is folded back inside them, so planets do not pile up on the limits.
function sizeAndMass(type, roll, from, cfg) {
  const between = (lo, hi, u) => lo + u * (hi - lo);
  if (type === 'gas') {
    const { massE: [lo, hi], spread } = cfg.GIANT_SIZE, massE = lo * Math.pow(hi / lo, roll.mass);
    return { radiusE: giantRadius(massE, cfg.GIANT_SIZE) * between(1 - spread, 1 + spread, roll.size), massE };
  }
  if (type === 'icegiant') { const radiusE = between(3.5, 4.5, roll.size); return { radiusE, massE: 17 * (radiusE / 3.9) ** 2 }; }
  if (type === 'subneptune') {   // the usual radius is the middle one: half of them are smaller (Fulton et al. 2017)
    const { radiusE: [lo, hi], usualRadiusE } = cfg.SUBNEPTUNE;
    const radiusE = lo + (hi - lo) * roll.size ** (Math.log((usualRadiusE - lo) / (hi - lo)) / Math.log(0.5));
    return { radiusE, massE: subNeptuneMass(radiusE, cfg.SUBNEPTUNE) };
  }
  if (type === 'strippedcore') {   // mass log-uniform, density fixed, so radius = (mass x Earth's density / density)^(1/3)
    const { massE: [mLo, mHi], densityGcc: d } = cfg.STRIPPED, massE = mLo * (mHi / mLo) ** roll.mass;
    return { radiusE: (massE * 5.51 / d) ** (1 / 3), massE };
  }
  if (type === 'steam') {   // mass log-uniform, density uniform (game choices), so radius = (mass x Earth's density / density)^(1/3)
    const { massE: [mLo, mHi], densityGcc: [dLo, dHi] } = cfg.STEAM, massE = mLo * (mHi / mLo) ** roll.mass;
    return { radiusE: (massE * 5.51 / between(dLo, dHi, roll.size)) ** (1 / 3), massE };
  }
  if (type === 'hycean') {   // mass log-uniform; radius uniform between the paper's lower and upper lines in log10(mass) (game choices)
    const { massE: [mLo, mHi], radiusLow: [a0, a1], radiusHigh: [b0, b1] } = cfg.HYCEAN, massE = mLo * (mHi / mLo) ** roll.mass, l = Math.log10(massE);
    return { radiusE: between(a0 + a1 * l, b0 + b1 * l, roll.size), massE };
  }
  if (type === 'iron') {   // mass and core mass fraction each uniform in their range (a game choice)
    const { massE: [mLo, mHi], cmf: [cLo, cHi] } = cfg.IRON, massE = between(mLo, mHi, roll.mass);
    return { radiusE: ironRadius(massE, between(cLo, cHi, roll.size), cfg.IRON), massE };
  }
  if (type === 'superpuff') {   // radius and mass each uniform in their range (a game choice), independent
    const { radiusE: [rLo, rHi], massE: [mLo, mHi] } = cfg.SUPERPUFF;
    return { radiusE: between(rLo, rHi, roll.size), massE: between(mLo, mHi, roll.mass) };
  }
  if (type === 'diamond') { const [lo, hi] = cfg.DIAMOND.radiusE, radiusE = between(lo, hi, roll.size); return { radiusE, massE: radiusE ** 3.7 }; }
  const [lo, hi] = RADII[type];
  let radiusE = between(lo, hi, roll.size);
  if (from) {
    radiusE = from * cfg.SIZE_STEP.typical * Math.exp(cfg.SIZE_STEP.spread * bell(roll.size, roll.mass));
    if (radiusE > hi) radiusE = hi * hi / radiusE;
    if (radiusE < lo) radiusE = lo * lo / radiusE;
    radiusE = Math.min(hi, Math.max(lo, radiusE));
  }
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

// `count` moons outward from `first` planet radii, each `ratio` times farther than the last. Kept only inside about half
// the planet's Hill sphere, where an orbit stays stable (Domingos et al. 2006).
function placeMoons(rand, p, star, z, cfg, { count, first, ratio, size }) {
  const between = (lo, hi) => lo + rand() * (hi - lo);
  const hill = p.a * Math.cbrt(p.massE * EARTH_PER_SUN / (3 * star.mass));
  const planetGm = gm(p.massE * EARTH_PER_SUN, cfg.UNITS_PER_AU);
  const moons = [];
  let radii = between(...first);
  for (let i = 0; i < count; i++) {
    const a = radii * p.radius;
    if (a > 0.45 * hill) break;
    let type = p.au >= z.snow ? 'ice' : 'barren';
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

// Drawn from the system's own numbers as each planet is built. For giants and Utopia this is what they get. For solid and
// ocean worlds it is replaced afterwards (solidMoons): it still runs so that the numbers placing the planets are unchanged.
export function makeMoons(rand, p, star, z, cfg) {
  const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
  let count = 0, first = [10, 20], ratio = [1.5, 1.9], size = [0.02, 0.06];
  if (p.type === 'gas') { count = int(3, 6); first = [7.5, 10]; ratio = [1.5, 1.8]; size = [0.12, 0.41]; }
  else if (p.type === 'icegiant') { count = int(2, 5); first = [7.5, 11]; ratio = [1.4, 1.9]; size = [0.04, 0.2]; }
  else if (p.type === 'utopia') { count = int(1, 2); first = [20, 30]; size = [0.15, 0.3]; }
  else if (['temperate', 'jungle', 'ocean'].includes(p.type)) { count = rand() < 0.35 ? 1 : 0; first = [25, 60]; size = [0.15, 0.3]; }
  else if (p.type === 'desert') count = rand() < 0.3 ? int(1, 2) : 0;
  else if (p.type === 'barren' || p.type === 'ice') count = rand() < 0.2 ? 1 : 0;
  return placeMoons(rand, p, star, z, cfg, { count, first, ratio, size });
}

// The moons of a solid or ocean world: one large one, or a tiny one or two, or none.
function solidMoons(rand, p, star, z, cfg) {
  const m = cfg.SOLID_MOONS;
  const icy = p.type === 'ice' || p.type === 'ocean';
  if (p.massE > m.largeMinPlanetMassE && p.radiusE <= m.largeMaxRadiusE[icy ? 'icy' : 'rocky'] && rand() < m.largeShare) {
    // Its orbit is drawn inside the stable zone, so that a small one (close to the star) does not lose the moon.
    const stable = 0.45 * p.a * Math.cbrt(p.massE * EARTH_PER_SUN / (3 * star.mass)) / p.radius;
    const first = [m.largeOrbit[0], Math.min(m.largeOrbit[1], stable)];
    return placeMoons(rand, p, star, z, cfg, { count: 1, first, ratio: m.smallStep, size: m.largeRadiusE });
  }
  const count = rand() < m.smallShare ? (rand() < m.smallTwoShare ? 2 : 1) : 0;
  return placeMoons(rand, p, star, z, cfg, { count, first: m.smallOrbit, ratio: m.smallStep, size: m.smallRadiusE });
}

// Resize a giant's moons together, keeping their densities, so that all of them weigh the right share of the planet.
function weighMoons(rand, p, cfg) {
  const [lo, hi] = cfg.GIANT_MOONS_MASS;
  const factor = p.massE * (lo + rand() * (hi - lo)) / p.moons.reduce((n, m) => n + m.massE, 0);
  for (const m of p.moons) {
    m.massE *= factor;
    m.radiusE *= Math.cbrt(factor);
    m.radius *= Math.cbrt(factor);
  }
}

// Widely spaced giants can run out of room before the system has the fewest planets its star should have. Such a system
// is built again, from the same numbers, with one giant fewer.
export function generateSystem(seed, cfg) {
  for (let drop = 0; ; drop++) {
    const system = build(seed, cfg, drop);
    if (system.planets.length >= BY_STAR[system.star.type].planets[0] || drop === 4) return system;
  }
}

function build(seed, cfg, drop) {
  const rand = rng(deriveSeed(seed, `system/v${GENERATOR_VERSION}`));
  const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
  const ordinary = weighted(rand, Object.fromEntries(Object.entries(STARS).filter(([, s]) => s.weight > 0).map(([k, s]) => [k, s.weight])));
  // Evolved stars (stage 7): their own roll, so every number drawn above and below is the same as for an ordinary star.
  const kindRoll = rng(deriveSeed(seed, `starkind/v${GENERATOR_VERSION}`))();
  const E = cfg.EVOLVED, cut1 = E.whiteDwarfShare, cut2 = cut1 + E.redGiantShare, cut3 = cut2 + E.neutronStarShare, cut4 = cut3 + E.blueGiantShare;
  const first = kindRoll < cut1 ? 'WD' : kindRoll < cut2 ? 'RG' : kindRoll < cut3 ? 'NS' : kindRoll < cut4 ? 'OB' : ordinary;
  const evolved = first === 'WD' || first === 'RG' || first === 'NS' || first === 'OB';
  // An exotic world (stage 6): its own roll and stream, so a system that gets none starts as before.
  const exoRand = rng(deriveSeed(seed, `exotic/v${GENERATOR_VERSION}`));
  const exoRolled = exoRand() < cfg.EXOTIC.share ? weighted(exoRand, cfg.EXOTIC.weights) : null;

  // Pairs and triples (Generation-Rules.md "Pairs and triples"): their own stream, so a single star starts as before. Only an
  // ordinary star with no Exotic world; the heavier of the two stars drawn is the main star, held still at the centre.
  const U = cfg.UNITS_PER_AU, M = cfg.MULTI;
  let type = first, multi = null;
  if (!evolved && exoRolled === null) {
    const pool = (1 - cut4) * (1 - cfg.EXOTIC.share), mr = rng(deriveSeed(seed, `multi/v${GENERATOR_VERSION}`)), roll = mr();
    if (roll < (M.pairShare + M.tripleShare) / pool) {
      const weights = Object.fromEntries(Object.entries(STARS).filter(([, s]) => s.weight > 0).map(([k, s]) => [k, s.weight]));
      const other = weighted(mr, weights);
      const [host, partner] = STARS[other].mass > STARS[first].mass ? [other, first] : [first, other];
      type = host;
      multi = { mr, partner, triple: roll >= M.pairShare / pool, round: mr() >= M.circumbinaryShare };   // round: planets round the main star only
      multi.circumbinary = !multi.round;
    }
  }
  const star = { type, ...STARS[type] };   // the star the planets are made for: for a circumbinary pair, both stars' mass and light
  const companions = [];
  let floorAu = 0, ceilAu = Infinity;
  if (multi) {
    const { mr } = multi, m1 = STARS[type].mass, m2 = STARS[multi.partner].mass, mu = m2 / (m1 + m2);
    const au12 = separationAu(mr, m1 + m2, multi.circumbinary ? M.pBandAu : M.sBandAu, M);
    const orbit = (role, name, starType, au, central, tilt) => {
      const s = STARS[starType];
      return { type: 'star', starType, role, name, au, a: au * U, period: YEAR_S * Math.sqrt(au ** 3 / central), phase: mr() * TAU, incl: (mr() - 0.5) * 2 * tilt, node: mr() * TAU,
        massE: s.mass / EARTH_PER_SUN, radius: s.radius * SUN_RADIUS_AU * U, color: s.color };
    };
    companions.push(orbit('companion', 'Companion star', multi.partner, au12, m1 + m2, M.tilt));
    if (multi.circumbinary) {
      floorAu = M.pFloor * stableRadiusOutside(au12, mu);
      const a = STARS[type], b = STARS[multi.partner];
      star.mass = m1 + m2;
      star.lum = a.lum + b.lum;
      star.teff = combinedTeff([a, b]);
      star.zones = zones(star);
    } else ceilAu = M.sLimit * stableRadiusRound(au12, mu);
    if (multi.triple) {
      const third = weighted(mr, Object.fromEntries(Object.entries(STARS).filter(([, s]) => s.weight > 0).map(([k, s]) => [k, s.weight])));
      const m3 = STARS[third].mass, au3 = separationAu(mr, m1 + m2 + m3, [Math.max(M.thirdMinAu, M.thirdFactor * au12), M.thirdMaxAu], M);
      companions.push(orbit('third', 'Third star', third, au3, m1 + m2 + m3, M.thirdTilt));
      ceilAu = Math.min(ceilAu, M.sLimit * stableRadiusRound(au3, m3 / (m1 + m2 + m3)));
    }
  }
  const z = zones(star), rules = BY_STAR[type];
  const starRadius = star.radius * SUN_RADIUS_AU * U;

  const target = int(...rules.planets);
  const giants = rand() < rules.giants ? [...Array(int(1, 2)).fill('gas'), ...Array(int(0, 2)).fill('icegiant')] : [];
  if (evolved) giants.length = Math.min(giants.length, 1);   // an evolved star keeps at most one gas giant (the survivors, Generation-Rules.md)
  const hotJupiter = rand() < 0.01 && !evolved && !multi?.circumbinary;
  // A sub-Neptune (Generation-Rules.md): its own roll, so a system without one starts as before. It is the innermost
  // planet. Heavy, it pushes the next planet far out: placed after the first or second planet it crowded the habitable zone
  // out (food worlds fell from 40.9 % to 36.5 % and 33.1 %), and placed last it had no room (M stars 1 % instead of 40 %).
  // An exotic world (stage 6): its own roll and its own stream, so a system that gets none starts as before. Only the Super-puff,
  // Iron and the Stripped core are made; a system that rolls another kind gets none yet. A system with a sub-Neptune never gets one. Each goes
  // inside the snow line: the Super-puff after the first planet, Iron after `CONFIG.IRON.after` planets (Generation-Rules.md).
  let sub = rng(deriveSeed(seed, `subneptune/v${GENERATOR_VERSION}`))() < rules.subneptune && !evolved;
  let exo = (exoRolled === 'superpuff' || exoRolled === 'iron') && !sub && !evolved ? exoRolled : null;   // never in a system with a sub-Neptune; evolved stars take their kinds from CONFIG.EVOLVED
  const stripped = exoRolled === 'strippedcore' && !sub && !hotJupiter && !evolved;   // placed first and very close in, like a hot Jupiter; never with one
  const steam = exoRolled === 'steam' && !sub && !hotJupiter && !evolved;   // placed first, at its own distance; never with a sub-Neptune or a hot Jupiter
  const hycean = exoRolled === 'hycean' && cfg.HYCEAN.stars.includes(type) && !evolved && !sub && !hotJupiter;   // only round M and K (Commander); placed first, by temperature
  const exoAfter = { superpuff: 1, iron: cfg.IRON.after };   // planets placed before it

  const planets = [];
  let belt = null, slotBelt = false, full = false;
  const [near, far] = cfg.FIRST_PLANET_AU;
  let floor = Math.max((near + rand() * (far - near)) * Math.sqrt(star.lum), 4 * star.radius * SUN_RADIUS_AU);   // nothing closer
  if (type === 'WD') floor = Math.max(floor, cfg.EVOLVED.whiteDwarf.minAu);   // nothing survives the giant phase closer in
  if (type === 'RG') {   // the first planet sits between the star's surface and the close limit
    const surface = cfg.EVOLVED.redGiant.surfaceFactor * star.radius * SUN_RADIUS_AU;
    floor = surface + rand() * Math.max(0, cfg.EVOLVED.redGiant.closeAu - surface);
  }
  if (type === 'NS') floor = Math.max(cfg.EVOLVED.neutronStar.firstAu[0] + rand() * (cfg.EVOLVED.neutronStar.firstAu[1] - cfg.EVOLVED.neutronStar.firstAu[0]), 4 * star.radius * SUN_RADIUS_AU);
  const limit = Math.min(type === 'OB' ? cfg.EVOLVED.blueGiant.farAu * 2 : cfg.OUTER_LIMIT_AU * star.mass, ceilAu);
  floor = Math.max(floor, floorAu);   // round both stars of a pair: outside the stable limit
  let small = 0;   // radius of the outermost small planet so far
  const draw = () => ({ type: rand(), size: rand(), mass: rand(), gap: rand(), gap2: rand() });
  let roll = draw();   // the next planet's numbers

  // Where a planet of this mass would go: some mutual Hill radii past the last one, and never inside `floor`.
  const place = (massE, giant) => {
    const last = planets[planets.length - 1];
    if (!last) return floor;
    const rule = giant || GIANTS.includes(last.type) ? cfg.SPACING_GIANT : cfg.SPACING_SMALL;
    const hillSize = Math.cbrt((last.massE + massE) * EARTH_PER_SUN / (3 * star.mass));
    const drawn = rule.typical * Math.exp(rule.spread * bell(roll.gap, roll.gap2));
    const half = Math.max(rule.min, Math.min(drawn, cfg.SPACING_MAX_HILL / hillSize)) * hillSize / 2;
    return Math.max(floor, last.au * (1 + half) / (1 - half));   // half = (a2 - a1) / (a2 + a1)
  };

  // The type and size depend on the distance, and the distance on the mass: move outward until they agree.
  // Returns false, adding nothing, if the planet would end up at `stop` or beyond.
  const add = (typeAt, stop = Infinity) => {
    let au = floor, planetType, size;
    for (;;) {
      planetType = typeAt(au);
      size = sizeAndMass(planetType, roll, small, cfg);
      const next = place(size.massE, GIANTS.includes(planetType));
      if (next <= au) break;
      au = next;
    }
    if (au >= stop) return false;
    if (planets.length && au >= limit) { full = true; return false; }
    const { radiusE, massE } = size;
    const p = {
      id: planets.length + 1, kind: 'planet', type: planetType, name: `Planet ${planets.length + 1}`,
      au, a: au * U, radiusE, massE, radius: radiusE * EARTH_RADIUS_AU * U, color: TYPES[planetType].color,
      period: YEAR_S * Math.sqrt(au ** 3 / star.mass), phase: rand() * TAU, incl: rand(), node: rand() * TAU,   // incl: see below
    };
    p.moons = hotJupiter && planets.length === 0 ? [] : makeMoons(rand, p, star, z, cfg);
    planets.push(p);
    if (!GIANTS.includes(planetType) && planetType !== 'subneptune' && planetType !== 'superpuff' && planetType !== 'iron' && planetType !== 'strippedcore' && planetType !== 'steam' && planetType !== 'hycean') small = radiusE;   // a sub-Neptune is not the small planets' family
    roll = draw();
    return true;
  };

  if (stripped) {   // the bare core of a giant that lost its gas: very close in, where the hot-Neptune desert is (Armstrong et al. 2020)
    const first = floor, [near, far] = cfg.STRIPPED.au;
    floor = Math.max((near + rand() * (far - near)) * Math.cbrt(star.mass), 4 * star.radius * SUN_RADIUS_AU);
    add(() => 'strippedcore');
    floor = first;
  }
  if (steam) {   // a hot water-rich planet: its equilibrium temperature (450 to 700 K) fixes its distance (Piaulet-Ghorayeb et al. 2024)
    const first = floor, { teqK: [tLo, tHi], teqConstK } = cfg.STEAM;
    floor = Math.max((teqConstK / (tLo + rand() * (tHi - tLo))) ** 2 * Math.sqrt(star.lum), 4 * star.radius * SUN_RADIUS_AU);
    add(() => 'steam');
    floor = first;
  }
  if (hycean) {   // an ocean world under a hydrogen air: its equilibrium temperature (250 to 430 K) fixes its distance (Madhusudhan et al. 2021)
    const first = floor, { teqK: [tLo, tHi], teqConstK } = cfg.HYCEAN;
    floor = Math.max((teqConstK / (tLo + rand() * (tHi - tLo))) ** 2 * Math.sqrt(star.lum), 4 * star.radius * SUN_RADIUS_AU);
    add(() => 'hycean');
    floor = first;
  }
  if (hotJupiter) {   // a giant that has moved in close; the other planets start well outside it
    const first = floor, [near, far] = cfg.HOT_JUPITER_AU;
    floor = Math.max((near + rand() * (far - near)) * Math.cbrt(star.mass), 4 * star.radius * SUN_RADIUS_AU);
    add(() => 'gas');
    floor = Math.max(first, planets[0].au * 3);
  }
  const pending = giants.slice(0, Math.max(0, giants.length - drop));
  const wantMore = () => planets.length < 10 && (planets.length < target || pending.length > 0);
  if (type === 'OB' && rand() < cfg.EVOLVED.blueGiant.giantShare) {   // a blue giant usually has no planet: at most one gas giant, far out
    floor = z.snow + rand() * (cfg.EVOLVED.blueGiant.farAu - z.snow);
    add(() => 'gas');
  }
  while (type !== 'OB' && !full && (wantMore() || !slotBelt)) {
    const last = planets[planets.length - 1];
    let au = place(last ? last.massE : 0, false);   // about where the next one would go...
    if (pending.length && (au >= z.snow || planets.length >= target - pending.length)) {   // ...closer in if it is a giant
      au = Math.max(place(pending[0] === 'gas' ? cfg.GIANT_SIZE.massE[0] : 17, true), au >= z.snow ? z.snow : 0);
    }
    if (au >= limit) break;
    if (au >= z.snow && !slotBelt) {   // the first slot past the snow line: where an asteroid belt can survive
      slotBelt = true;
      if (pending.length || rand() < 0.8) {   // most systems have a belt (Commander)
        const mid = Math.max(au, last ? last.au * cfg.BELT_CLEAR : 0);
        belt = { inner: mid * 0.85 * U, outer: mid * 1.2 * U, mid: mid * U };
        floor = mid * 1.8;
        continue;
      }
    }
    if (!wantMore()) { if (au >= z.snow) break; floor = z.snow; continue; }   // all planets placed: only the belt is left
    if (au >= z.snow) {
      floor = Math.max(floor, z.snow);   // ice and giants form only out here, however light the one placed is
      const next = pending.shift() || (rand() < 0.3 && type !== 'WD' ? 'icegiant' : 'ice');
      add(() => next);
    }
    else if (planets.length < target - pending.length) {
      // A planet that would cross the snow line waits until the belt has had the first slot out there.
      const wantSub = sub;   // the first inner place
      const wantExo = exo && planets.length >= exoAfter[exo];
      const added = wantSub ? add(() => 'subneptune', z.snow) : wantExo ? add(() => exo, z.snow) : add((at) => worldType(() => roll.type, at, star, z, cfg), slotBelt ? Infinity : z.snow);
      if (added && wantSub) sub = false;
      if (added && wantExo) exo = null;
      if (!added && !full) floor = z.snow;
    }
    else floor = z.snow;   // inner system is full: jump out to where the giants form
  }

  // How far each orbit is tipped out of the system's plane (docs/vault/Orbit-Tilts.md). Which case a planet is in is only
  // known once all are placed, so the number drawn for it above is turned into an angle here.
  const disturbed = rng(deriveSeed(seed, 'tilts'))() < cfg.TILT_DISTURBED_SHARE;
  for (const p of planets) p.incl = orbitTilt(p.incl, p, { disturbed, few: planets.length <= cfg.TILT_FEW_PLANETS, z }, cfg);

  // Moons (Generation-Rules.md), settled after all the planets are built so the numbers that place them are unaffected.
  // A planet locked to its star has none: the tides would likely have removed them.
  for (const p of planets) {
    if (locksToStar(p.au, star.mass, cfg)) p.moons = [];
    else if (p.type !== 'utopia') {
      const own = rng(deriveSeed(seed, `moons/v${GENERATOR_VERSION} ${p.id}`));   // this planet's moons' own numbers
      if (GIANTS.includes(p.type)) weighMoons(own, p, cfg);
      else p.moons = solidMoons(own, p, star, z, cfg);
    }
  }

  // Rings (Generation-Rules.md): giants past the snow line only. Their own numbers, so no planet or moon changes.
  for (const p of planets) {
    const ringed = GIANTS.includes(p.type) && p.au >= z.snow;
    p.rings = !ringed ? null : rng(deriveSeed(seed, `rings/v${GENERATOR_VERSION} ${p.id}`))() < cfg.RING_BRIGHT_SHARE ? 'bright' : 'faint';
  }

  let asteroid = null;
  if (belt) {   // the largest body in the belt, about the size of Ceres (470 km)
    const radiusE = 0.074;
    asteroid = { name: 'Largest asteroid', type: 'asteroid', radiusE, massE: 1.6e-4, radius: radiusE * EARTH_RADIUS_AU * U,
      color: TYPES.asteroid.color, au: belt.mid / U, a: belt.mid, period: YEAR_S * Math.sqrt((belt.mid / U) ** 3 / star.mass),
      phase: rand() * TAU, incl: (rand() - 0.5) * 0.06, node: rand() * TAU };
  }
  return { seed, version: GENERATOR_VERSION, star: { ...star, radiusSuns: star.radius, radius: starRadius }, companions, planetsRound: multi ? (multi.circumbinary ? 'both' : 'main') : null, planets, belt, asteroid };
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
