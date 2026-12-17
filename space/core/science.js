// Real physics and real star figures. Pure: no drawing, no DOM.
// Star values: Mamajek's main-sequence table, version 2022.04.16 (mass, radius and luminosity, Sun = 1).
// https://www.pas.rochester.edu/~emamajek/EEM_dwarf_UBVIJHK_colors_Teff.txt
// color: how the star looks, from Harre & Heller 2021, "Digital color codes of stars", Table 5 (https://arxiv.org/abs/2101.06254),
// at the row nearest the star's temperature: 3400, 5100, 5800, 6500 and (A5V, not listed) 8000 K.
// teff: surface temperature in kelvin, from the same Mamajek table.
// weight: share of M to A dwarfs near the Sun, from https://www.pas.rochester.edu/~emamajek/memo_star_dens.html
import { TYPES } from './planets.js';
import { GIANTS } from './spin.js';

export const STARS = Object.freeze({
  M: { spectral: 'M3V', label: 'red dwarf',         short: 'small red dwarf', mass: 0.37, radius: 0.36, lum: 0.0162, teff: 3430, weight: 77,  color: 0xffa250 },
  K: { spectral: 'K2V', label: 'orange dwarf',      short: 'cool orange dwarf', mass: 0.82, radius: 0.78, lum: 0.37, teff: 5100, weight: 14,  color: 0xffd6b0 },
  G: { spectral: 'G2V', label: 'yellow dwarf',      short: 'medium yellow dwarf', mass: 1.00, radius: 1.01, lum: 1.02, teff: 5770, weight: 6,   color: 0xffede6 },
  F: { spectral: 'F5V', label: 'yellow-white star', short: 'hot yellow-white star', mass: 1.33, radius: 1.47, lum: 3.6, teff: 6550, weight: 3,   color: 0xdddeff },
  A: { spectral: 'A5V', label: 'white star',        short: 'hot white star', mass: 1.88, radius: 1.79, lum: 12.3, teff: 8100, weight: 0.6, color: 0x9ab0ff },
  // Evolved stars (stage 7, Generation-Rules.md "Stage 7 proposal", approved by the Commander 2026-12-15). weight 0: never drawn
  // as an ordinary star; CONFIG.EVOLVED rolls them. Every number here is a game choice or general knowledge NOT checked against
  // a source, except where noted. White dwarf: 0.6 Msun and 0.0125 Rsun are typical values (general knowledge); 7000 K lies in
  // the 4000 to 10000 K range of the rule (Agol 2011 limit: under 10000 K); brightness from L = R^2 (T/5772)^4. Its zone:
  // Agol 2011 (arXiv:1103.2791) habitable zone 0.005 to 0.02 AU; the snow line is a game choice (5 AU). Red giant: 1 Msun
  // (Lopez et al. 2005, arXiv:astro-ph/0503520, 1 Msun case); 20 Rsun and 4500 K are general knowledge, not checked; its habitable
  // zone is Lopez's 2 to 9 AU, with ice beyond. color: the nearest row of Harre & Heller 2021 used above (F for 7000 K, K for 4500 K).
  WD: { spectral: 'DA', label: 'white dwarf', short: 'white dwarf', name: 'White dwarf', phase: 'dead star, no fusion', mass: 0.6, radius: 0.0125, lum: 0.00034, teff: 7000, weight: 0, color: 0xdddeff,
    zones: Object.freeze({ hzIn: 0.005, hzOut: 0.02, snow: 5 }) },
  RG: { spectral: 'K3III', label: 'red giant', short: 'red giant', name: 'Red giant', phase: 'giant branch', mass: 1.0, radius: 20, lum: 148, teff: 4500, weight: 0, color: 0xffd6b0,
    zones: Object.freeze({ hzIn: 2, hzOut: 9, snow: 9 }) },
  // Stage 8 (Generation-Rules.md "Stage 8"). Neutron star shown as a pulsar: 1.4 Msun and 12 km (1.7e-5 Rsun) are general knowledge, not
  // checked; it gives almost no light (0.00001 Suns, a game choice) and has no habitable zone; the snow line is 5 AU as for a white dwarf.
  // Blue giant (B2 III; O stars not told apart): mass 8 Msun lies inside the 6 to 10 of b Centauri (Janson et al. 2021); radius 7 Rsun,
  // 20000 K and 7000 Suns are general knowledge, not checked; zones are the Sun's edges scaled by sqrt(brightness) (Claude's arithmetic).
  NS: { spectral: 'PSR', label: 'pulsar', short: 'pulsar (neutron star)', name: 'Pulsar', phase: 'neutron star, spinning 6 ms', mass: 1.4, radius: 0.0000172, lum: 0.00001, teff: 0, weight: 0, color: 0xbfd4ff,
    zones: Object.freeze({ hzIn: 0, hzOut: 0, snow: 5 }) },
  OB: { spectral: 'B2III', label: 'blue giant', short: 'blue giant (B star)', name: 'Blue giant', phase: 'giant, short-lived', mass: 8, radius: 7, lum: 7000, teff: 20000, weight: 0, color: 0x9ab0ff,
    zones: Object.freeze({ hzIn: 80, hzOut: 140, snow: 226 }) },
});

// Standard constants.
export const SUN_RADIUS_AU = 0.00465047;
export const EARTH_RADIUS_AU = 4.2635e-5;
export const AU_KM = 149.6e6;
export const YEAR_S = 3.15576e7;
export const EARTH_PER_SUN = 3.003e-6;   // Earth's mass as a share of the Sun's

// The air a world type has, taken from the real planet it is modelled on: scale height (km, how fast the air thins) and
// that planet's gravity (m/s^2). NASA fact sheets, https://nssdc.gsfc.nasa.gov/planetary/factsheet/ (the ice giant is the
// mean of Uranus and Neptune). Types not listed are treated as airless.
const EARTH_AIR = { scaleKm: 8.5, gravity: 9.82 };
export const ATMOSPHERES = Object.freeze({
  temperate: EARTH_AIR, jungle: EARTH_AIR, ocean: EARTH_AIR, utopia: EARTH_AIR,
  desert:   { scaleKm: 11.0, gravity: 3.73 },    // Mars
  toxic:    { scaleKm: 15.9, gravity: 8.87 },    // Venus
  icegiant: { scaleKm: 23.7, gravity: 10.1 },
  subneptune: { scaleKm: 23.7, gravity: 10.1 },   // thick air, no source for its make-up: the ice giant's values (simplified)
  superpuff: { scaleKm: 23.7, gravity: 10.1 },   // as the sub-Neptune (simplified); the real gravity is far lower, so the floor comes out high
  // Steam air of GJ 9827 d: scale height kT/(m g) with T 620 K, m 18 amu (water), g 7.5 m/s2 from its 3.02 Earth masses and
  // 1.98 radii (Piaulet-Ghorayeb et al. 2024; Claude's arithmetic). One value for every steam world (simplified).
  steam:    { scaleKm: 38, gravity: 7.5 },
  // Hycean air: the paper's mean molecular weight 4.0, isothermal 300 to 400 K (Madhusudhan et al. 2021); scale height kT/(m g) gives
  // 46 to 62 km for K2-18 b (13.4 m/s2) and 54 to 72 km for TOI-270 d (Claude's arithmetic). One value for all (simplified).
  hycean:   { scaleKm: 55, gravity: 12 },
  gas:      { scaleKm: 59.5, gravity: 11.19 },   // Saturn
});

// An icy surface is young and cracked only where tides heat it: on a moon close to its giant. Other ice worlds, planets
// included, keep their craters, as Callisto does (https://science.nasa.gov/jupiter/moons/callisto/facts).
export function isOldIce(body, world, cfg) {
  if (body.type !== 'ice') return false;
  const parent = world.bodies[body.parent];
  return !(body.kind === 'moon' && GIANTS.includes(parent.type) && body.def.a / parent.def.radius < cfg.ICE_CRACK_RADII);
}

// Eclipses: the share of the star's disc still showing past one other body, both seen from the same point. s and o are
// the angular radii of the star and the body, d the angle between their centres. All of it hidden is the umbra, part of
// it the penumbra (NASA, https://science.nasa.gov/eclipses/geometry/). Small-angle areas; the disc is evenly bright
// (simplified: no limb darkening, no light bent through air). render/surface.js does the same sum on the graphics card.
export function sunShare(s, o, d) {
  if (d >= s + o) return 1;
  if (d <= Math.abs(o - s)) return o >= s ? 0 : 1 - (o * o) / (s * s);
  const part = (r, other) => r * r * Math.acos(Math.max(-1, Math.min(1, (d * d + r * r - other * other) / (2 * d * r))));
  const kite = 0.5 * Math.sqrt(Math.max(0, (s + o - d) * (d + s - o) * (d - s + o) * (d + s + o)));
  return 1 - (part(s, o) + part(o, s) - kite) / (Math.PI * s * s);
}

// Which bodies can throw a shadow on this one: a planet's moons; a moon's planet. (Moon on moon is left out.)
export function shadowCasters(body, bodies) {
  if (body.kind === 'moon') return [bodies[body.parent]];
  return body.kind === 'planet' ? bodies.filter((b) => b.kind === 'moon' && b.parent === body.id) : [];
}

// The lowest altitude a ship can hold over a planet, moon or asteroid, in km (null for the star, which is not covered yet).
// With air: FLOOR_SCALE_HEIGHTS scale heights, the air squeezed tighter by stronger gravity (20 x 8.5 = 170 km on Earth,
// where SLATS held 167 km on its engine). Without air: terrain and lumpy gravity set it (the Moon mapping orbit, 50 km).
// Simplified: one factor for every kind of air, and no oblateness, radiation belts or rings.
export function orbitalFloorKm(body, cfg) {
  if (!body.def || body.kind === 'star') return null;
  const air = body.kind === 'planet' && ATMOSPHERES[body.type];
  if (!air) return cfg.AIRLESS_FLOOR_KM;
  const gravity = EARTH_AIR.gravity * body.def.massE / body.def.radiusE ** 2;
  return cfg.FLOOR_SCALE_HEIGHTS * air.scaleKm * air.gravity / gravity;
}

export const ALBEDO = 0.3;   // share of light reflected: Earth's value, assumed for every planet

// Sphere of influence (Laplace): how far out a body's pull matters more for a ship than its parent's perturbation.
// r = distance to the parent x (mass / parent mass)^(2/5). Earth: about 924,000 km. Used in mission design (patched conics).
export const sphereOfInfluence = (distance, mass, parentMass) => distance * (mass / parentMass) ** 0.4;

// Habitable zone: Kopparapu et al. 2013 (https://arxiv.org/abs/1301.6674), the starlight a planet may get, in Earth's
// share, at the moist greenhouse (inner) and maximum greenhouse (outer) limits, fitted to the star's temperature:
// S = s + a*x + b*x^2 + c*x^3 + d*x^4 with x = teff - 5780. The fit ends at 7200 K, so hotter stars use that value
// (a simplification). For the Sun: 0.99 to 1.70 AU. Snow line about 2.7 AU for the Sun, scaled by brightness alone.
const MOIST = [1.0140, 8.1774e-5, 1.7063e-9, -4.3241e-12, -6.6462e-16];
const MAXIMUM = [0.3438, 5.8942e-5, 1.6558e-9, -3.0045e-12, -5.2983e-16];
export function zones(star) {
  if (star.zones) return star.zones;   // an evolved star: fixed zones (see STARS)
  const x = Math.min(star.teff, 7200) - 5780;
  const edge = ([s, a, b, c, d]) => Math.sqrt(star.lum / (s + a * x + b * x ** 2 + c * x ** 3 + d * x ** 4));
  return { hzIn: edge(MOIST), hzOut: edge(MAXIMUM), snow: 2.7 * Math.sqrt(star.lum) };
}

// Largest stable orbit (AU) round the heavier star of a circular pair, separation `sepAu`; mu = m2 / (m1 + m2), m2 the other star.
// Holman & Wiegert 1999 (arXiv:astro-ph/9809315), equation 1 with e = 0. Fitted for mu 0.1 to 0.9, so mu is held inside that.
export const stableRadiusRound = (sepAu, mu) => sepAu * (0.464 - 0.380 * Math.min(0.9, Math.max(0.1, mu)));
// Smallest stable orbit (AU) round both stars of a circular pair: the same paper, equation 3 with e = 0.
export function stableRadiusOutside(sepAu, mu) {
  const m = Math.min(0.9, Math.max(0.1, mu));
  return sepAu * (1.60 + 4.12 * m - 5.09 * m * m);
}
// One effective temperature (K) for the light of several stars seen from far away: the peak of the summed black-body spectra,
// each weighted by its surface area, turned back into a temperature with Wien's law (the method of Kane & Hinkel 2013,
// arXiv:1211.2812, section 3.1). stars: [{ teff, radius }], radius in Suns.
export function combinedTeff(stars) {
  const h = 6.626e-34, c = 2.998e8, k = 1.381e-23;
  let bestLight = 0, peak = 0;
  for (let i = 0; i < 800; i++) {
    const lambda = 1e-7 * 30 ** (i / 799);   // 100 nm to 3000 nm
    let light = 0;
    for (const s of stars) light += s.radius * s.radius / (lambda ** 5 * (Math.exp(h * c / (lambda * k * s.teff)) - 1));
    if (light > bestLight) { bestLight = light; peak = lambda; }
  }
  return 2.898e-3 / peak;
}

// Kepler's third law: years = sqrt(AU^3 / star mass).
export const periodYears = (au, mass) => Math.sqrt(au ** 3 / mass);

// Planetary equilibrium temperature in kelvin (no greenhouse effect, no internal heat).
export const equilibriumTemp = (au, lum, albedo = ALBEDO) => 278.6 * ((1 - albedo) * lum) ** 0.25 / Math.sqrt(au);

// Gravitational parameter G*M in game units^3 / s^2, for a mass given in Suns.
export const gm = (suns, unitsPerAu) => 4 * Math.PI * Math.PI * suns * unitsPerAu ** 3 / (YEAR_S * YEAR_S);

export function zoneName(au, z) {
  if (au < z.hzIn) return 'Too hot for liquid water';
  if (au <= z.hzOut) return 'Habitable zone';
  return au < z.snow ? 'Too cold for liquid water' : 'Beyond the snow line (ice)';
}

// The zone in one word, for the system list.
export const zoneShort = (au, z) => (au < z.hzIn ? 'Hot' : au <= z.hzOut ? 'Habitable' : 'Cold');

const num = (v) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2));
const whole = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const span = (seconds) => {
  const d = seconds / 86400;
  return d < 2 ? `${num(seconds / 3600)} hours` : d < 730 ? `${whole(d)} days` : `${num(seconds / YEAR_S)} years`;
};

// A distance for the screen: AU when it is large enough to read that way, otherwise thousands of km.
export function fmtDistance(units, unitsPerAu) {
  const au = units / unitsPerAu;
  return au >= 0.01 ? `${au.toFixed(2)} AU` : `${whole(units * AU_KM / unitsPerAu)} km`;
}

// A speed for the screen, in km/s (one decimal below 10, so slow drifting still shows).
export function fmtSpeed(unitsPerSecond, unitsPerAu) {
  const kms = unitsPerSecond * AU_KM / unitsPerAu;
  return `${kms > 0.05 && kms < 9.95 ? kms.toFixed(1) : whole(kms)} km/s`;
}

// The rows of the Details window for a body: [label, value] pairs.
export function bodyDetails(body, world, cfg) {
  const star = STARS[world.system.star.type], z = zones(world.system.star), kmPerUnit = AU_KM / cfg.UNITS_PER_AU;
  if (body.kind === 'wormhole') {   // Theory: allowed by general relativity, never seen (Generation-Rules.md); the lights are Invented
    const w = body.wormhole, r = Math.hypot(body.x, body.y, body.z);
    return [
      ['Type', 'Wormhole'],
      ['Leads to', w.toName],
      ['Distance from the star', `${num(r / cfg.UNITS_PER_AU)} AU`],
      ['Above or below the plane', `${Math.abs(Math.asin(body.y / r) * 180 / Math.PI).toFixed(0)} degrees ${body.y < 0 ? 'below' : 'above'}`],
      ['Lit area', `${whole(body.radius * kmPerUnit)} km across the lights, blinking beacons set up on purpose`],
    ];
  }
  if (body.kind === 'star' && body.def) {   // a companion or third star
    const s = STARS[body.def.starType];
    return [
      ['Type', `${s.spectral} ${s.label} (${s.phase || 'main sequence'})`],
      ['Radius', `${whole(body.radius * kmPerUnit)} km (${s.radius} x the Sun)`],
      ['Mass', `${s.mass} x the Sun`],
      ['Brightness', `${s.lum} x the Sun`],
      ['Distance from the main star', `${num(body.def.au)} AU`],
      ['Orbit', `${num(body.def.period / YEAR_S)} years`],
    ];
  }
  if (body.kind === 'star') {
    return [
      ['Type', `${star.spectral} ${star.label} (${star.phase || 'main sequence'})`],
      ['Radius', `${whole(body.radius * kmPerUnit)} km (${star.radius} x the Sun)`],
      ['Mass', `${star.mass} x the Sun`],
      ['Brightness', `${star.lum} x the Sun`],
      ['Habitable zone', z.hzOut > 0 ? `${num(z.hzIn)} to ${num(z.hzOut)} AU` : 'none'],
      ['Snow line', `${num(z.snow)} AU`],
      ['Planets', String(world.system.planets.length)],
      ...(world.system.companions.length ? [['Other stars', String(world.system.companions.length)]] : []),
    ];
  }
  const d = body.def, parent = world.bodies[body.parent];
  const starAu = body.kind === 'moon' ? parent.def.au : d.au;   // a moon gets its planet's sunlight
  const k = equilibriumTemp(starAu, world.system.star.lum);   // the system's light: both stars' summed, round a pair
  const rows = [
    ['Type', body.kind === 'moon' ? `Moon (${TYPES[body.type].label.toLowerCase()})` : TYPES[body.type].label],
    ['Radius', body.flat >= cfg.FLATTEN_SHOWN
      ? `${whole(body.radius * kmPerUnit)} km at the equator, ${whole(body.radius * (1 - body.flat) * kmPerUnit)} km at the poles (${num(d.radiusE)} x Earth)`
      : `${whole(body.radius * kmPerUnit)} km (${num(d.radiusE)} x Earth)`],
    ['Mass', `${d.massE < 0.01 ? d.massE.toExponential(1) : num(d.massE)} x Earth`],
    ['Surface gravity', `${num(d.massE / d.radiusE ** 2)} g`],
    body.kind === 'moon'
      ? ['Distance from planet', `${whole(d.a * kmPerUnit)} km`]
      : ['Distance from star', `${d.au.toFixed(d.au < 1 ? 3 : 2)} AU`],
    ['Orbital period', span(d.period)],
    ['Orbit tilt', `${(Math.abs(d.incl) * 180 / Math.PI).toFixed(1)} degrees from ${body.kind !== 'moon' ? 'the system\'s plane' : d.lean ? 'its planet\'s equator' : 'its planet\'s orbit plane'}`],
    ['Day length', body.spin.locked ? `locked: the same face always to the ${body.kind === 'moon' ? 'planet' : 'star'}` : `${num(body.spin.period / 3600)} hours`],
    ['Axial tilt', `${Math.round(body.spin.tilt * 180 / Math.PI)} degrees${body.spin.tilt > Math.PI / 2 ? ' (turns backwards)' : ''}`],
    ['Temperature', `about ${Math.round(k)} K (${Math.round(k - 273.15)} C), before any greenhouse effect`],
    ['Zone', zoneName(starAu, z)],
  ];
  const above = ['gas', 'icegiant', 'subneptune', 'superpuff', 'steam', 'hycean'].includes(body.type) ? 'cloud tops' : 'surface';
  rows.push(['Orbital floor', `${whole(orbitalFloorKm(body, cfg))} km above the ${above}`]);
  if (body.kind === 'planet') rows.push(['Moons', String(d.moons.length)]);
  if (d.rings) rows.push(['Rings', d.rings === 'bright' ? 'Bright ice' : 'Faint and dark, too faint to see']);
  rows.push(['Resources', TYPES[body.type].resources.join(', ')]);
  return rows;
}
