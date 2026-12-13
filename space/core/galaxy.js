// How the Milky Way looks from inside it: starlight added up along each line of sight, dimmed by dust on the way.
// Pure: no drawing. Shape from Bland-Hawthorn & Gerhard 2016, "The Galaxy in Context" (https://arxiv.org/abs/1602.07702);
// numbers in VIEW.GALAXY. Simplified: no spiral arms, thick disc or halo, one colour of light, and the dust clumps are
// random noise, so the dark lanes are not the real ones. The home system is given the Sun's place and tilt (a game choice).
import { rng } from './rng.js';

const RAD = Math.PI / 180;

// Smooth random noise, 0 to 1, about one bump per unit
function noiseField(seed) {
  const rand = rng(seed), N = 32, table = Float32Array.from({ length: N * N * N }, () => rand());
  const at = (x, y, z) => table[((x & 31) * 32 + (y & 31)) * 32 + (z & 31)];
  const mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
  return (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = ease(x - i), v = ease(y - j), w = ease(z - k);
    return mix(mix(mix(at(i, j, k), at(i + 1, j, k), u), mix(at(i, j + 1, k), at(i + 1, j + 1, k), u), v),
      mix(mix(at(i, j, k + 1), at(i + 1, j, k + 1), u), mix(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), u), v), w);
  };
}

// Returns light(l, b): the brightness toward galactic longitude l and latitude b (radians), in arbitrary units
export function milkyWay(seed, g) {
  const noise = noiseField(seed);
  const barCos = Math.cos(g.barAngle * RAD), barSin = Math.sin(g.barAngle * RAD);
  return (l, b) => {
    const dx = -Math.cos(b) * Math.cos(l), dy = Math.cos(b) * Math.sin(l), dz = Math.sin(b);
    let sum = 0, mags = 0, near = 0;
    for (let i = 1; i <= g.steps; i++) {
      const far = g.reach * (i / g.steps) ** 2, ds = far - near, s = near + ds / 2;   // finer steps close by
      near = far;
      const x = g.sunR + dx * s, y = dy * s, z = g.sunZ + dz * s, out = Math.hypot(x, y) - g.sunR;
      const disc = Math.exp(-out / g.discLength - Math.abs(z) / g.discHeight);
      const bulge = g.bulge * Math.exp(-Math.hypot((x * barCos + y * barSin) / g.bar[0], (y * barCos - x * barSin) / g.bar[1], z / g.bar[2]));
      let dust = Math.exp(-out / g.discLength - Math.abs(z) / g.dustHeight);
      if (dust > 0.02) {   // clouds: patchy at two sizes, thick knots and clear gaps, averaging about 1
        const n = (noise(x * 5, y * 5, z * 9) * 2 + noise(x * 13 + 7, y * 13, z * 23)) / 3;
        dust *= 8 * n * n * n * 0.9;
      }
      const step = g.dustPerKpc * dust * ds;
      sum += (disc + bulge) * Math.exp(-(mags + step / 2) / 1.086) * ds;
      mags += step;
    }
    return sum;
  };
}

// Where a direction in the game points in the galaxy. The system's plane stands for the ecliptic (planets run from +x to +z,
// so its north is -y). Galactic centre and north pole in ecliptic longitude and latitude: standard J2000 values.
const ecliptic = (lon, lat) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), -Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD)];
const CENTRE = ecliptic(266.84, -5.54), NORTH = ecliptic(180.02, 29.81);
const ALONG = [   // longitude 90 degrees: north x centre, in the sky's handedness
  CENTRE[1] * NORTH[2] - CENTRE[2] * NORTH[1], CENTRE[2] * NORTH[0] - CENTRE[0] * NORTH[2], CENTRE[0] * NORTH[1] - CENTRE[1] * NORTH[0],
];
const dot = (a, x, y, z) => a[0] * x + a[1] * y + a[2] * z;
export function galacticOf(x, y, z) {
  return { l: Math.atan2(dot(ALONG, x, y, z), dot(CENTRE, x, y, z)), b: Math.asin(Math.max(-1, Math.min(1, dot(NORTH, x, y, z)))) };
}
