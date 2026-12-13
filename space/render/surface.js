// A planet surface worked out by the graphics card for every pixel, so it stays sharp from low orbit and calm from far off:
// noise is added in ever finer layers only while a layer is bigger than a pixel. No image files: the only data is a small
// block of random numbers made at start-up, which the fine layers read instead of working each one out.
import * as THREE from 'three';
import { VIEW } from '../core/config.js';
import { rng, deriveSeed } from '../core/rng.js';
import { PAINTS } from './surface-kinds.js';

// The random block, shared by every painted planet
let noiseBlock = null, noiseSeed = null;
function noiseTexture(masterSeed) {
  if (noiseBlock && noiseSeed === masterSeed) return noiseBlock;
  noiseSeed = masterSeed;
  const n = VIEW.SURFACE.noiseSize, data = new Uint8Array(n * n * n), rand = rng(deriveSeed(masterSeed, 'surface noise'));
  for (let i = 0; i < data.length; i++) data[i] = rand() * 256;
  noiseBlock = new THREE.Data3DTexture(data, n, n, n);
  Object.assign(noiseBlock, { format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
  noiseBlock.wrapS = noiseBlock.wrapT = noiseBlock.wrapR = THREE.RepeatWrapping;
  return noiseBlock;
}

// vSunward: the direction of the star (at the world's origin) in the planet's own turning frame, for shading crater walls
const MAX_CASTERS = 6;   // the most moons a planet can have (core/system.js)
const VERTEX_HEAD = 'varying vec3 vSurfacePos;\nvarying vec3 vSunward;\nvarying vec3 vFromCentre;\n';
// vFromCentre: the same point from the planet's centre along the world's axes, for shadows
const VERTEX_PLACE = 'vSurfacePos = position;\nvFromCentre = mat3(modelMatrix) * position;\nvSunward = transpose(mat3(modelMatrix)) * -modelMatrix[3].xyz;';

// Shadows of other bodies (eclipses). Everything is measured from this planet's centre, which keeps the numbers small.
// The sum is sunShare() in core/science.js.
const SHADOWS = `
varying vec3 vFromCentre;
uniform vec3 uStar;
uniform float uStarRadius;
uniform vec4 uCaster[${MAX_CASTERS}];   // place and radius
uniform int uCasters;
float sunShare(float s, float o, float d) {
  if (d >= s + o) return 1.0;
  if (d <= abs(o - s)) return o >= s ? 0.0 : 1.0 - (o * o) / (s * s);
  float a = s * s * acos(clamp((d * d + s * s - o * o) / (2.0 * d * s), -1.0, 1.0));
  float b = o * o * acos(clamp((d * d + o * o - s * s) / (2.0 * d * o), -1.0, 1.0));
  float kite = 0.5 * sqrt(max(0.0, (s + o - d) * (d + s - o) * (d - s + o) * (d + s + o)));
  return clamp(1.0 - (a + b - kite) / (3.14159265 * s * s), 0.0, 1.0);
}
float sunLeft(vec3 p) {
  vec3 toStar = uStar - p;
  float far = length(toStar), s = asin(min(1.0, uStarRadius / far)), left = 1.0;
  toStar /= far;
  for (int i = 0; i < uCasters; i++) {
    vec3 toIt = uCaster[i].xyz - p;
    float near = length(toIt);
    toIt /= near;
    if (dot(toIt, toStar) < 0.5 || near > far) continue;   // not between here and the star
    float d = atan(length(cross(toIt, toStar)), dot(toIt, toStar));
    left *= sunShare(s, asin(min(1.0, uCaster[i].w / near)), d);
  }
  return left;
}
`;

const SHARED = `
varying vec3 vSurfacePos;
varying vec3 vSunward;
vec3 surfaceGlow = vec3(0.0);
uniform highp sampler3D uNoise;
uniform float uNoiseSize;
uniform uint uSeed;

// Gradient noise on a whole-number lattice (integer hash, so it holds up at tens of thousands of cells across the planet)
vec3 surfaceGradient(ivec3 c, uint seed) {
  uvec3 q = uvec3(c) * uvec3(1597334673u, 3812015801u, 2798796415u);
  uint h = (q.x ^ q.y ^ q.z ^ seed) * 2654435769u;
  h ^= h >> 15; h *= 2246822519u; h ^= h >> 13;
  return vec3(float(h & 1023u), float((h >> 10) & 1023u), float((h >> 20) & 1023u)) / 511.5 - 1.0;
}
float surfaceNoise(vec3 p, uint seed) {
  vec3 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  ivec3 c = ivec3(i);
  #define CORNER(x, y, z) dot(surfaceGradient(c + ivec3(x, y, z), seed), f - vec3(x, y, z))
  return mix(mix(mix(CORNER(0, 0, 0), CORNER(1, 0, 0), u.x), mix(CORNER(0, 1, 0), CORNER(1, 1, 0), u.x), u.y),
             mix(mix(CORNER(0, 0, 1), CORNER(1, 0, 1), u.x), mix(CORNER(0, 1, 1), CORNER(1, 1, 1), u.x), u.y), u.z);
}
// The cheap kind for fine layers: one read of the random block, eased between its points
float blockNoise(vec3 p) {
  vec3 i = floor(p), f = p - i;
  return textureLod(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / uNoiseSize, 0.0).r * 1.3 - 0.65;
}
// x: the sum of the layers that can be seen at this pixel size; y: how much the unseen ones would have varied it
vec2 surfaceLayers(vec3 p, float freq, int count, float gain, float pixel, uint seed) {
  float sum = 0.0, lost = 0.0, amp = 0.5;
  for (int k = 0; k < count; k++) {
    float fade = 1.0 - smoothstep(0.25, 0.7, freq * pixel);
    if (fade > 0.0) {
      uint own = seed + uint(k) * 1013u;
      vec3 shift = vec3(float(own % 251u), float(own % 241u), float(own % 239u)) + 0.37;
      sum += amp * fade * (freq < 4.0 ? surfaceNoise(p * freq, own) : blockNoise((k % 2 == 0 ? p : p.zxy) * freq + shift));
    }
    lost += amp * amp * (1.0 - fade * fade);
    amp *= gain; freq *= 2.03;
  }
  return vec2(sum, sqrt(lost) * 0.25);
}

// Craters in ever smaller sizes, about as many per area at each size for its size (so numbers go as 1 / diameter^2).
// x: light and shadow on the walls and rims, facing the sun or away; y: brighter fresh debris and darker floors.
vec2 craters(vec3 dir, float freq, int count, float chance, float pixel, vec3 sun, uint seed) {
  vec3 level = sun - dir * dot(sun, dir);   // the sun's direction along the ground
  vec2 sum = vec2(0.0);
  for (int k = 0; k < count; k++) {
    float fade = 1.0 - smoothstep(0.1, 0.3, freq * pixel);
    if (fade <= 0.0) break;
    uint own = seed + uint(k) * 2003u;
    bool swap = k % 2 == 1;
    vec3 q = (swap ? dir.zxy : dir) * freq, light = swap ? level.zxy : level;
    ivec3 base = ivec3(floor(q - 0.5));
    for (int n = 0; n < 8; n++) {
      ivec3 c = base + ivec3(n & 1, (n >> 1) & 1, n >> 2);
      vec3 what = surfaceGradient(c, own + 977u) * 0.5 + 0.5;
      if (what.x > chance) continue;
      // A crater reaches at most 1.7 x 0.43 = 0.73 cells, and the cells not looked at are at least 0.75 away
      vec3 off = q - (vec3(c) + 0.5 + surfaceGradient(c, own) * 0.25);
      float far = length(off), d = far / (0.17 + 0.26 * what.y * what.y);
      if (d >= 1.7) continue;
      float slope = d < 1.0 ? -d * d : (1.7 - d) / 0.7 * 0.6;
      sum.x += fade * slope * dot(off / max(far, 1e-4), light);
      float fresh = what.z > 0.86 ? 1.0 : 0.15;
      sum.y += fade * (d < 0.75 ? -0.12 : fresh * 0.5 * (1.0 - smoothstep(1.0, 1.7, d)) * smoothstep(0.75, 1.0, d));
    }
    freq *= 2.3;
  }
  return sum;
}

// A network of thin winding lines (cracks, canyons), each set finer than the last
float lines(vec3 p, float freq, int count, float width, float pixel, uint seed) {
  float sum = 0.0, weight = 1.0;
  for (int k = 0; k < count; k++) {
    float fade = 1.0 - smoothstep(0.25 * width * 6.0, 0.7, freq * pixel * 4.0);
    float line = 0.0;
    if (fade > 0.0) line = 1.0 - smoothstep(width * 0.4, width, abs(surfaceNoise(p * freq + float(k) * 7.31, seed + uint(k) * 1013u)));
    sum += weight * mix(width * 2.0, line, fade);   // too fine to see: its average
    weight *= 0.7; freq *= 2.6;
  }
  return sum;
}
`;

const FRAGMENT_PAINT = `
{
  vec3 dir = normalize(vSurfacePos);
  float facing = dot(normalize(vNormal), normalize(vViewPosition));
  vec3 color = vec3(0.5);
  paint(dir, length(fwidth(dir)) * 0.7, facing, normalize(vSunward), color, surfaceGlow);
  // Air: a thin veil straight down, thick toward the limb (none where there is no air)
  diffuseColor.rgb = mix(color, C_air, 1.0 - exp(-P_haze / max(facing, 0.04)));
}
`;

export function hasSurface(body) { return body.type in VIEW.SURFACE.kinds; }

export function surfaceMaterial(body, masterSeed, old = false) {
  const S = VIEW.SURFACE, kind = old ? S.kinds[body.type].old : S.kinds[body.type];
  // Each type's numbers become constants (P_name) and its colours a list of uniforms (C_name)
  const numbers = Object.entries({ terrainGain: S.terrainGain, detailGain: S.detailGain, haze: 0, ...S.defaults, ...kind.numbers });
  const colors = Object.entries({ air: 0x000000, ...kind.colors });
  const defines = numbers.map(([n, v]) => `#define P_${n} (${Number(v).toFixed(5)})\n`).join('')
    + `uniform vec3 uColor[${colors.length}];\n` + colors.map(([n], i) => `#define C_${n} uColor[${i}]\n`).join('');
  const uniforms = {
    uNoise: { value: noiseTexture(masterSeed) }, uNoiseSize: { value: S.noiseSize },
    uSeed: { value: deriveSeed(masterSeed, `surface ${body.id}`) },
    uColor: { value: colors.map(([, hex]) => new THREE.Color(hex)) },
    // Set every frame by view.js
    uStar: { value: new THREE.Vector3() }, uStarRadius: { value: 0 }, uCasters: { value: 0 },
    uCaster: { value: Array.from({ length: MAX_CASTERS }, () => new THREE.Vector4()) },
  };
  // Ordinary lit material, so light, night side and depth match every other body; only the colour is replaced
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERTEX_PLACE);
    shader.fragmentShader = defines + SHADOWS + SHARED + PAINTS[kind.paint] + shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>' + FRAGMENT_PAINT)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += surfaceGlow;')
      // only the star's direct light is blocked: the faint all-round light stays
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= sunLeft(vFromCentre);');
  };
  material.userData.shade = uniforms;
  material.customProgramCacheKey = () => `surface-${body.type}${old ? '-old' : ''}`;
  return material;
}
