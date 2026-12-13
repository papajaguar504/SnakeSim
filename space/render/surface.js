// A planet surface worked out by the graphics card for every pixel, so it stays sharp from low orbit and calm from far off:
// noise is added in ever finer layers only while a layer is bigger than a pixel. No image files: the only data is a small
// block of random numbers made at start-up, which the fine layers read instead of working each one out.
import * as THREE from 'three';
import { VIEW } from '../core/config.js';
import { rng, deriveSeed } from '../core/rng.js';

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

const VERTEX_HEAD = 'varying vec3 vSurfacePos;\n';

const FRAGMENT_HEAD = `
varying vec3 vSurfacePos;
uniform highp sampler3D uNoise;
uniform float uNoiseSize;
uniform uint uSeed;
uniform float uSea, uCloud, uTerrainGain, uDetailGain, uHaze;
uniform vec3 uDeep, uShallow, uForest, uGrass, uDesert, uTundra, uRock, uSnow, uCloudColor, uAir;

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

vec3 surfaceColor(vec3 dir, float pixel, float facing) {
  // Terrain height: continents and coasts
  vec2 h = surfaceLayers(dir, 1.6, 14, uTerrainGain, pixel, uSeed);
  float soft = h.y + fwidth(h.x) * 0.5 + 0.0005;
  float land = smoothstep(uSea - soft, uSea + soft, h.x);
  float high = clamp((h.x - uSea) / 0.3, 0.0, 1.0);

  // Patchiness from hundreds of kilometres down to a few hundred metres, and where it rains
  float patches = surfaceLayers(dir, 24.0, 10, uDetailGain, pixel, uSeed + 71u).x;
  float wet = surfaceLayers(dir, 3.1, 5, 0.65, pixel, uSeed + 137u).x + patches * 0.25;

  // Climate by latitude (the poles lie on the orbit's axis): wet tropics, dry belt near 30 degrees, forests, tundra, ice
  float lat = degrees(asin(clamp(abs(dir.y), 0.0, 1.0))) + wet * 14.0 + patches * 5.0;
  float dry = smoothstep(10.0, 22.0, lat) * (1.0 - smoothstep(32.0, 45.0, lat));
  vec3 ground = mix(uGrass, uForest, smoothstep(-0.05, 0.05, wet + patches * 0.7));
  ground = mix(ground, uDesert, dry * (1.0 - smoothstep(-0.08, 0.12, wet)));
  ground = mix(ground, uTundra, smoothstep(58.0, 66.0, lat));
  ground = mix(ground, uRock, smoothstep(0.35, 0.65, high + patches * 0.4));
  // Snow lies higher up the nearer the equator
  float snowline = mix(0.85, 0.0, smoothstep(15.0, 72.0, lat));
  ground = mix(ground, uSnow, smoothstep(snowline - 0.06, snowline + 0.06, high + patches * 0.2));
  ground *= clamp(1.0 + patches * 1.3, 0.6, 1.45);

  vec3 sea = mix(uDeep, uShallow, smoothstep(uSea - 0.07, uSea, h.x));
  // Currents and plankton blooms colour the water in streaks
  float swirl = surfaceLayers(dir + patches * 0.04, 14.0, 5, uDetailGain, pixel, uSeed + 601u).x;
  sea = mix(sea, uShallow, smoothstep(0.02, 0.35, swirl) * 0.55);
  sea *= clamp(1.0 + patches * 0.5 + swirl * 0.5, 0.65, 1.5);
  sea = mix(sea, uSnow, smoothstep(72.0, 77.0, lat + patches * 20.0));   // sea ice
  vec3 color = mix(sea, ground, land);

  // Weather: clouds bent into swirls; more at the equator and in the storm belts, fewer in the dry belt
  vec3 bend = vec3(blockNoise(dir * 3.0 + 11.3), blockNoise(dir.yzx * 3.0 + 47.9), blockNoise(dir.zxy * 3.0 + 83.1)) * 0.7;
  vec2 c = surfaceLayers(dir * vec3(1.0, 1.7, 1.0) + bend * 0.35, 2.6, 11, uDetailGain * 0.9, pixel, uSeed + 503u);
  float alat = degrees(asin(clamp(abs(dir.y), 0.0, 1.0)));
  vec3 away = (vec3(alat) - vec3(0.0, 55.0, 25.0)) / vec3(9.0, 12.0, 10.0);   // how far from each belt
  float belt = dot(exp(-away * away), vec3(0.07, 0.07, -0.09));
  float cloud = smoothstep(uCloud - c.y, uCloud + 0.2 + c.y, c.x + belt);
  float thick = clamp(0.75 + (c.x - uCloud) * 1.2 + patches * 0.8, 0.25, 0.95);
  // Cloud tops are lumpy and banded, never a flat white sheet
  vec3 tops = uCloudColor * clamp(0.86 + patches * 0.7 + (c.x - uCloud) * 0.25, 0.62, 1.05);
  color = mix(color, tops, cloud * thick);
  // Small fair-weather cumulus, in fields, a few to some tens of kilometres across
  vec2 puff = surfaceLayers(dir + bend * 0.004, 330.0, 4, 0.8, pixel, uSeed + 701u);
  float field = smoothstep(-0.12, 0.2, surfaceLayers(dir, 30.0, 2, 0.7, pixel, uSeed + 809u).x);
  color = mix(color, uCloudColor, smoothstep(0.08 - puff.y, 0.36 + puff.y, puff.x) * field * 0.85);

  // Air: a thin veil straight down, thick toward the limb
  float haze = 1.0 - exp(-uHaze / max(facing, 0.04));
  return mix(color, uAir, haze);
}
`;

const FRAGMENT_PAINT = `
{
  vec3 dir = normalize(vSurfacePos);
  diffuseColor.rgb = surfaceColor(dir, length(fwidth(dir)) * 0.7, dot(normalize(vNormal), normalize(vViewPosition)));
}
`;

export function hasSurface(body) { return body.type === 'temperate'; }

export function surfaceMaterial(body, masterSeed) {
  const S = VIEW.SURFACE, c = (hex) => ({ value: new THREE.Color(hex) });
  const uniforms = {
    uNoise: { value: noiseTexture(masterSeed) }, uNoiseSize: { value: S.noiseSize }, 
    uSeed: { value: deriveSeed(masterSeed, `surface ${body.id}`) },
    uSea: { value: S.seaLevel }, uCloud: { value: S.cloudLevel }, uHaze: { value: S.haze },
    uTerrainGain: { value: S.terrainGain }, uDetailGain: { value: S.detailGain },
    uDeep: c(S.colors.deep), uShallow: c(S.colors.shallow), uForest: c(S.colors.forest), uGrass: c(S.colors.grass), uDesert: c(S.colors.desert),
    uTundra: c(S.colors.tundra), uRock: c(S.colors.rock), uSnow: c(S.colors.snow), uCloudColor: c(S.colors.cloud), uAir: c(S.colors.air),
  };
  // Ordinary lit material, so light, night side and depth match every other body; only the colour is replaced
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurfacePos = position;');
    shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + FRAGMENT_PAINT);
  };
  material.customProgramCacheKey = () => 'surface-temperate';
  return material;
}
