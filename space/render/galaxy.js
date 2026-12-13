// The Milky Way behind everything: worked out once at load from core/galaxy.js and painted on the sky.
import * as THREE from 'three';
import { VIEW } from '../core/config.js';
import { deriveSeed } from '../core/rng.js';
import { milkyWay, galacticOf } from '../core/galaxy.js';

export function milkyWayTexture(masterSeed) {
  const g = VIEW.GALAXY, w = g.width, h = w / 2, data = new Uint8Array(w * h * 4);
  const light = milkyWay(deriveSeed(masterSeed, 'milky way'), g);
  const values = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    const up = ((j + 0.5) / h - 0.5) * Math.PI;
    for (let i = 0; i < w; i++) {
      const round = ((i + 0.5) / w - 0.5) * 2 * Math.PI;
      const { l, b } = galacticOf(Math.cos(up) * Math.cos(round), Math.sin(up), Math.cos(up) * Math.sin(round));
      values[j * w + i] = light(l, b);
    }
  }
  // Black is the sky at the galaxy's pole; full brightness is all but the brightest half percent
  const dark = light(0, Math.PI / 2), full = Float32Array.from(values).sort()[Math.floor(values.length * 0.995)];
  values.forEach((v, i) => {
    const shown = g.peak * Math.min(1, Math.max(0, (v - dark) / (full - dark))) ** g.gamma;
    data.set([shown, shown * 0.96, shown * 0.9, 255], i * 4);
  });
  const texture = new THREE.DataTexture(data, w, h);
  Object.assign(texture, { mapping: THREE.EquirectangularReflectionMapping, colorSpace: THREE.SRGBColorSpace,
    magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, needsUpdate: true });
  return texture;
}
