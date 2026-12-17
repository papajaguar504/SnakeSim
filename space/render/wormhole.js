// A wormhole as drawn: a small dark sphere ringed by blinking lights, as if the place had been set up on purpose (Generation-Rules.md,
// Wormholes; the look is Invented, Science-Audit.md F). Reads the body; never changes it. No lensing is simulated.
import * as THREE from 'three';

let glow = null;   // one soft round light texture for every beacon
function glowTexture() {
  if (glow) return glow;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.35, 'rgba(255,255,255,0.7)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  glow = new THREE.CanvasTexture(c);
  return glow;
}

const here = new THREE.Vector3();   // reused every frame

// body: a world body of kind 'wormhole'. V: VIEW.WORMHOLE. cfg: CONFIG. Returns { group, update(camera, time) }.
export function wormholeLights(body, V, cfg) {
  const group = new THREE.Group(), kmToUnits = cfg.UNITS_PER_AU / 149.6e6;
  group.position.set(body.x, body.y, body.z);
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(cfg.WORMHOLES.mouthKm * kmToUnits, 32, 24), new THREE.MeshBasicMaterial({ color: V.mouthColor }));
  group.add(mouth);
  // The ring lies across the line from the star, so it faces anyone coming in from the star's side
  const ring = new THREE.Group();
  ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(body.x, body.y, body.z).normalize());
  group.add(ring);
  const radius = body.radius * V.ringFrac, lights = [];
  for (let i = 0; i < V.lights; i++) {
    const a = (i / V.lights) * Math.PI * 2;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: V.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sprite.position.set(radius * Math.cos(a), radius * Math.sin(a), 0);
    ring.add(sprite);
    lights.push(sprite);
  }
  const real = V.lightKm * kmToUnits;
  return {
    group,
    // time: ship seconds (never warped), so the blinking is the same at any time warp
    update(camera, time) {
      const head = ((time / V.cycleSeconds) % 1) * V.lights, tan = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      lights.forEach((s, i) => {
        const behind = (((head - i) % V.lights) + V.lights) % V.lights;   // 0 = the light the chase is on, growing as it fades behind
        s.material.opacity = Math.max(V.idle, 1 - behind / (V.lights * 0.5));
        const dist = s.getWorldPosition(here).distanceTo(camera.position);
        s.scale.setScalar(Math.max(real, dist * V.minScreen * tan));
      });
    },
  };
}
