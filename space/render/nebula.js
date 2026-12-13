// The nebula sky: clouds of glowing gas and black dust, a different sky for every system. Drawn once at load by the graphics
// card onto the six faces of a box around everything, so it is infinitely far. No image files. See docs/vault/Sky.md.
import * as THREE from 'three';
import { VIEW } from '../core/config.js';
import { deriveSeed } from '../core/rng.js';

const FRAG = `
precision highp float;
varying vec3 vDir;
uniform float uStrength, uCover, uSeed;
uniform vec3 uGas, uCore, uOxygen, uReflect;
float hash(vec3 p) { p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// The layer count is handed in so the compiler cannot unroll the loop: unrolled, the first visit took 30 s to compile (not 1 s)
uniform int uOctaves;
float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int k = 0; k < uOctaves; k++) { s += a * noise(p); p = p * 2.07 + 11.3; a *= 0.52; } return s; }
vec3 warp(vec3 p) { return p + 1.4 * (vec3(fbm(p + 3.1), fbm(p + 17.7), fbm(p + 41.2)) - 0.5); }
// a cloud: a soft body with bright wisps, only in some parts of the sky
float cloud(vec3 d, float off, float scale, out float wisp) {
  float where = smoothstep(0.56 - uCover, 0.76 - uCover, fbm(d * 1.3 + off));
  vec3 q = warp(d * scale + off);
  float body = smoothstep(0.34, 0.75, fbm(q));
  wisp = pow(1.0 - abs(2.0 * fbm(q * 2.3 + 5.0) - 1.0), 6.0) * where * body;
  return where * body;
}
void main() {
  vec3 d = normalize(vDir);
  float w1, w2;
  float red = cloud(d, uSeed, 2.6, w1), blue = cloud(d, uSeed + 23.0, 3.1, w2);
  float core = smoothstep(0.45, 0.95, red);
  vec3 col = mix(uGas, uCore, core) * (red * red * 0.9 + w1 * 0.7);
  col += uOxygen * core * smoothstep(0.45, 0.7, fbm(warp(d * 4.0 + uSeed + 7.0))) * 0.7;
  col += uReflect * (blue * blue * 0.8 + w2 * 0.6);
  col *= uStrength;
  // black dust in front
  vec3 q = warp(d * 3.3 + uSeed + 61.0);
  float dust = smoothstep(0.52, 0.72, fbm(q)) * smoothstep(0.35, 0.65, fbm(d * 1.7 + uSeed + 90.0));
  col *= 1.0 - 0.88 * dust;
  // many faint stars
  vec3 cell = d * 420.0;
  float h = hash(floor(cell));
  float star = step(0.985, h) * (1.0 - smoothstep(0.05, 0.45, length(fract(cell) - 0.5)));
  col += vec3(0.8, 0.85, 1.0) * star * hash(floor(cell) + 9.0) * (1.0 - 0.8 * dust);
  col = col / (1.0 + col * 0.35);
  gl_FragColor = vec4(col, 1.0);
}`;

export function nebulaSky(renderer, masterSeed) {
  const n = VIEW.NEBULA;
  // uSeed shifts the noise, so each system gets its own clouds (kept small: the noise loses detail far out)
  const seed = n.picked[masterSeed] ?? (deriveSeed(masterSeed, 'nebula') % 1000) / 10;
  const target = new THREE.WebGLCubeRenderTarget(n.size, { colorSpace: THREE.SRGBColorSpace });
  const colour = (hex) => ({ value: new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace) });   // used as written
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    uniforms: { uOctaves: { value: 7 }, uStrength: { value: n.strength }, uCover: { value: n.cover }, uSeed: { value: seed },
      uGas: colour(n.colors.hydrogen), uCore: colour(n.colors.hot), uOxygen: colour(n.colors.oxygen), uReflect: colour(n.colors.reflection) },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: FRAG,
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(10, 64, 48), material), scene = new THREE.Scene();
  scene.add(sphere);
  new THREE.CubeCamera(1, 100, target).update(renderer, scene);
  sphere.geometry.dispose(); material.dispose();
  return target.texture;
}
