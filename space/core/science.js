// Real-science facts about a star or planet, for the Details window. Pure: no drawing, no DOM.
// Star values: Mamajek's main-sequence table, version 2022.04.16 (mass, radius and luminosity, Sun = 1).
// https://www.pas.rochester.edu/~emamajek/EEM_dwarf_UBVIJHK_colors_Teff.txt
// The generator does not use these yet, so they do not change how a system is laid out or lit.
export const STARS = Object.freeze({
  M: { spectral: 'M3V', label: 'red dwarf', mass: 0.37, radius: 0.36, lum: 0.0162 },
  K: { spectral: 'K2V', label: 'orange dwarf', mass: 0.82, radius: 0.78, lum: 0.37 },
  G: { spectral: 'G2V', label: 'yellow dwarf', mass: 1.00, radius: 1.01, lum: 1.02 },
  F: { spectral: 'F5V', label: 'yellow-white star', mass: 1.33, radius: 1.47, lum: 3.6 },
  A: { spectral: 'A5V', label: 'white star', mass: 1.88, radius: 1.79, lum: 12.3 },
});

export const ALBEDO = 0.3;   // share of light reflected: Earth's value, assumed for every planet until types exist

// Zone edges in AU, all scaled by the square root of the star's brightness (a simplification).
// Habitable zone from Kopparapu et al. 2013 (the Sun's 0.95 to 1.67 AU); snow line about 2.7 AU for the Sun.
export function zones(star) {
  const k = Math.sqrt(star.lum);
  return { hzIn: 0.95 * k, hzOut: 1.67 * k, snow: 2.7 * k };
}

// Kepler's third law: years = sqrt(AU^3 / star mass).
export const periodYears = (au, mass) => Math.sqrt(au ** 3 / mass);

// Planetary equilibrium temperature in kelvin (no greenhouse effect, no internal heat).
export const equilibriumTemp = (au, lum, albedo = ALBEDO) => 278.6 * ((1 - albedo) * lum) ** 0.25 / Math.sqrt(au);

export function zoneName(au, z) {
  if (au < z.hzIn) return 'Too hot for liquid water';
  if (au <= z.hzOut) return 'Habitable zone';
  return au < z.snow ? 'Too cold for liquid water' : 'Beyond the snow line (ice)';
}

const num = (v) => (v >= 10 ? v.toFixed(0) : v.toFixed(2));
const days = (years) => (years < 2 ? `${Math.round(years * 365.25)} days` : `${num(years)} years`);

// The rows of the Details window for a body: [label, value] pairs.
export function bodyDetails(body, system, cfg) {
  const star = STARS[system.star.type];
  const size = ['Size', `radius ${Math.round(body.radius)} units`];
  if (body.kind === 'star') {
    const z = zones(star);
    return [
      ['Type', `${star.spectral} ${star.label} (main sequence)`],
      size,
      ['Real size', `${star.radius} x the Sun`],
      ['Mass', `${star.mass} x the Sun`],
      ['Brightness', `${star.lum} x the Sun`],
      ['Habitable zone', `${num(z.hzIn)} to ${num(z.hzOut)} AU`],
      ['Snow line', `${num(z.snow)} AU`],
    ];
  }
  const au = body.def.a / cfg.UNITS_PER_AU;
  const k = equilibriumTemp(au, star.lum);
  return [
    ['Type', body.def.gas ? 'Gas giant' : 'Terrestrial (rocky)'],
    size,
    ['Distance from star', `${au.toFixed(2)} AU`],
    ['Orbital period', `${days(periodYears(au, star.mass))} (in game: ${Math.round(body.def.period / 60)} min)`],
    ['Temperature', `about ${Math.round(k)} K (${Math.round(k - 273.15)} C), before any greenhouse effect`],
    ['Zone', zoneName(au, zones(star))],
  ];
}
