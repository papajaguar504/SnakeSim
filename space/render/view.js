// Everything three.js. Reads the simulation, never changes it.
import * as THREE from 'three';
import { VIEW } from '../core/config.js';
import { rng, deriveSeed, randInSphere } from '../core/rng.js';
import { orbitPosition } from '../core/system.js';
import { spinAngle } from '../core/spin.js';
import { orbitPlane } from '../core/world.js';
import { fmtDistance, periodYears, AU_KM, YEAR_S, STARS } from '../core/science.js';
import { targetInfo, speedOf } from '../core/sim.js';
import { hasSurface, surfaceMaterial } from './surface.js';
import { nebulaSky } from './nebula.js';
import { ringMesh } from './rings.js';
import { wormholeLights } from './wormhole.js';
import { isOldIce, shadowCasters } from '../core/science.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

// renderer: one kept from the last system (a jump builds the scene again but reuses the canvas); dispose() frees the scene and leaves it.
export function createView(sim, parent, renderer = null) {
  const cfg = sim.cfg;
  // The ship is drawn at its real size. The model and camera are laid out for a 2.6 unit hull, then shrunk by this.
  const shipScale = VIEW.SHIP_LENGTH_M / 1000 * cfg.UNITS_PER_AU / AU_KM / 2.6;
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });   // log depth: near and far objects both render cleanly
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
    parent.appendChild(renderer.domElement);
  }
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, shipScale, VIEW.CAMERA_FAR);

  scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x202030, 0.25));   // faint ambient so night sides are not pure black

  scene.background = nebulaSky(renderer, sim.seed);   // infinitely far: it turns with the camera and never moves
  // It lives only on the graphics card: draw it again if the card was reset (three.js has restored itself by then)
  const restoreSky = () => { scene.background = nebulaSky(renderer, sim.seed); };
  renderer.domElement.addEventListener('webglcontextrestored', restoreSky);

  // Stars: a distant shell that follows the camera, so they never parallax
  const skyRand = rng(deriveSeed(sim.seed, 'sky'));
  const starPos = [];
  for (let i = 0; i < VIEW.SKY_STARS; i++) {
    const v = randInSphere(skyRand, 1), l = Math.hypot(v.x, v.y, v.z) || 1;
    starPos.push(v.x / l * VIEW.SKY_RADIUS, v.y / l * VIEW.SKY_RADIUS, v.z / l * VIEW.SKY_RADIUS);
  }
  const sky = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3)),
    new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false })
  );
  sky.frustumCulled = false;
  sky.renderOrder = -1; sky.material.depthWrite = false;   // behind everything, however far away it is
  scene.add(sky);

  // Space dust: a lattice of specks that wraps around the ship, so you can see speed and drift
  const dustRand = rng(deriveSeed(sim.seed, 'dust'));
  const dustBase = new Float64Array(VIEW.DUST_COUNT * 3);
  for (let i = 0; i < dustBase.length; i++) dustBase[i] = dustRand() * VIEW.DUST_CELL;
  const dustAttr = new THREE.Float32BufferAttribute(new Float32Array(VIEW.DUST_COUNT * 3), 3);
  const dust = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', dustAttr),
    new THREE.PointsMaterial({ color: 0x99bbff, size: 1.8, sizeAttenuation: false, transparent: true, opacity: 0.7 })
  );
  dust.frustumCulled = false;
  scene.add(dust);

  // Star: a glowing sphere with a soft corona, and the light that shines on everything. Type sets color and size.
  const star = sim.world.system.star, bodies = sim.world.bodies;
  const starMesh = new THREE.Mesh(new THREE.SphereGeometry(star.radius, 48, 32), new THREE.MeshBasicMaterial({ color: star.color }));
  scene.add(starMesh);
  scene.add(new THREE.Mesh(
    new THREE.SphereGeometry(star.radius * 1.35, 48, 32),
    new THREE.MeshBasicMaterial({ color: star.color, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false })
  ));
  scene.add(new THREE.PointLight(star.color, 2.6, 0, 0));   // decay 0: far planets are lit as well as near ones (a game choice)

  // Planets, moons and the asteroid: drawn from the world data, plus a faint line for each orbit
  const leaning = ({ tilt, node }) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(node), 0, Math.sin(node)), tilt);
  const meshes = new Map(), moonLines = [], leans = new Map();   // leans: each body's axis tilt
  const UP = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion();
  const objects = new Map([[bodies[0], starMesh]]);   // every selectable body and the object that draws it
  const orbitLine = (def, points, color, opacity) => {
    const pts = [], tmp = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < points; i++) { orbitPosition(def, (i / points) * Math.PI * 2, tmp); pts.push(new THREE.Vector3(tmp.x, tmp.y, tmp.z)); }
    const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
    line.frustumCulled = false;
    scene.add(line);
    return line;
  };
  // A companion or third star: a glowing sphere with a corona and a faint orbit line. Planets round both stars of a pair also get its
  // light, scaled by its brightness against the main star's; round one star a far companion adds none (Generation-Rules.md).
  const companions = [];
  for (const b of bodies) {
    if (b.kind !== 'star' || !b.def) continue;
    const m = new THREE.Mesh(new THREE.SphereGeometry(b.radius, 48, 32), new THREE.MeshBasicMaterial({ color: b.color }));
    m.add(new THREE.Mesh(new THREE.SphereGeometry(b.radius * 1.35, 48, 32),
      new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false })));
    scene.add(m);
    objects.set(b, m);
    orbitLine(b.def, 1024, 0x6a5a30, 0.4);
    let light = null;
    if (sim.world.system.planetsRound === 'both' && b.def.role === 'companion') {
      light = new THREE.PointLight(b.color, Math.min(2.6, 2.6 * STARS[b.def.starType].lum / STARS[star.type].lum), 0, 0);
      scene.add(light);
    }
    companions.push([b, m, light]);
  }
  for (const b of bodies) {
    if (!b.def || b.kind === 'star') continue;
    const m = new THREE.Mesh(new THREE.SphereGeometry(b.radius, 128, 96), hasSurface(b) ? surfaceMaterial(b, sim.seed, isOldIce(b, sim.world, sim.cfg)) : new THREE.MeshLambertMaterial({ color: b.color }));
    m.scale.y = 1 - b.flat;   // squashed along its own axis; the tilt and spin turn it from there
    if (b.def.rings === 'bright') m.add(ringMesh(b.radius, VIEW.RING_BANDS));   // a child: it takes the planet's tilt
    scene.add(m);
    meshes.set(b, m);
    // Upright on its orbit's plane (a moon: its planet's), then its own tilt; a giant's moon stands on its tipped orbit
    leans.set(b, leaning(b.def.base || orbitPlane(b.def)).multiply(leaning(b.def.lean || b.spin)));
    objects.set(b, m);
    if (b.kind === 'planet') orbitLine(b.def, 2048, 0x2a5a78, 0.45);   // many points: these circles are millions of units across
    if (b.kind === 'moon') moonLines.push([orbitLine(b.def, 256, 0x3a6a66, 0.35), bodies[b.parent]]);
  }

  // Wormholes: fixed, a dark sphere ringed by blinking lights; selectable like any body
  const wormholes = [];
  for (const b of bodies) {
    if (b.kind !== 'wormhole') continue;
    const w = wormholeLights(b, VIEW.WORMHOLE, cfg);
    scene.add(w.group);
    objects.set(b, w.group);
    wormholes.push(w);
  }

  const casting = new Map([...meshes.keys()].map((b) => [b, shadowCasters(b, bodies)]));

  // Far bodies are smaller than a pixel: a dot for each, so they show as points of light, as in real space
  const dotAttr = new THREE.Float32BufferAttribute(new Float32Array(bodies.length * 3), 3);
  const dotColor = new THREE.Float32BufferAttribute(new Float32Array(bodies.length * 3), 3);
  const tint = new THREE.Color();
  bodies.forEach((b, i) => { tint.set(b.color); dotColor.array.set([tint.r, tint.g, tint.b], i * 3); });
  const dots = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', dotAttr).setAttribute('color', dotColor),
    new THREE.PointsMaterial({ size: 2.5, sizeAttenuation: false, vertexColors: true }));
  dots.frustumCulled = false;
  scene.add(dots);

  // The asteroid belt: scattered rocks between its two edges
  const belt = sim.world.system.belt;
  let turnBelt = () => {};
  if (belt) {
    const rand = rng(deriveSeed(sim.seed, 'belt')), pts = [];
    for (let i = 0; i < VIEW.BELT_ROCKS; i++) {
      const r = belt.inner + rand() * (belt.outer - belt.inner), a = rand() * Math.PI * 2;
      pts.push(Math.cos(a) * r, (rand() - 0.5) * r * 0.05, Math.sin(a) * r);
    }
    const rocks = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)),
      new THREE.PointsMaterial({ color: 0x8a8070, size: 1.4, sizeAttenuation: false }));
    rocks.frustumCulled = false;
    scene.add(rocks);
    // Every rock goes round at its own rate (Kepler: the inner ones faster). Very slow: a turn takes years, as real belts do
    const spots = Array.from({ length: VIEW.BELT_ROCKS }, (_, i) => {
      const x = pts[i * 3], z = pts[i * 3 + 2], r = Math.hypot(x, z);
      return { r, a: Math.atan2(z, x), rate: Math.PI * 2 / (periodYears(r / cfg.UNITS_PER_AU, star.mass) * YEAR_S) };
    });
    let turned = 0;
    turnBelt = (t) => {
      if (Math.abs(t - turned) < 10) return;   // they creep: every 10 seconds is plenty
      turned = t;
      const at = rocks.geometry.attributes.position;
      spots.forEach((s, i) => at.setXYZ(i, Math.cos(s.a + s.rate * t) * s.r, at.getY(i), Math.sin(s.a + s.rate * t) * s.r));
      at.needsUpdate = true;
    };
  }

  // Ship: a cone pointing along -Z (its forward)
  const shipGeo = new THREE.ConeGeometry(0.8, 2.6, 12);
  shipGeo.rotateX(-Math.PI / 2);
  const ship = new THREE.Mesh(shipGeo, new THREE.MeshLambertMaterial({ color: 0xff5533 }));
  ship.scale.setScalar(shipScale);
  scene.add(ship);

  // Warp effects: an engine glow, faint streaks around the ship, and soft distortion at the screen edges (#warpfx).
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.set(0, 0, 1.6);
  ship.add(glow);
  const streakRand = rng(deriveSeed(sim.seed, 'streaks'));
  const streaks = Array.from({ length: VIEW.STREAK_COUNT }, () => ({ a: streakRand() * Math.PI * 2, r: 8 + streakRand() * 50, z: streakRand() }));
  const streakAttr = new THREE.Float32BufferAttribute(new Float32Array(VIEW.STREAK_COUNT * 6), 3);
  const streakMat = new THREE.LineBasicMaterial({ color: 0x99ccff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const streakLines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', streakAttr), streakMat);
  streakLines.frustumCulled = false;
  streakLines.scale.setScalar(shipScale);
  scene.add(streakLines);
  const warpFx = document.getElementById('warpfx');
  let warpLevel = 0, charge = 0, scroll = 0;   // 0..1, eased so effects never pop

  renderer.compile(scene, camera);   // build every surface now, so a planet coming into view never stalls the game
  const onResize = () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', onResize);

  // Camera state (presentation only)
  let camYaw = 0, camPitch = 0, camInit = false, wasLooking = false, centering = false, zoom = 1;
  const camRel = new THREE.Vector3();           // camera offset from the ship, so it never lags at high speed
  const want = new THREE.Vector3(), camQ = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const lookFwd = new THREE.Vector3();
  const bracket = document.getElementById('bracket'), blabel = bracket.querySelector('span');
  const tmp = new THREE.Vector3();

  // Where a body is on screen: pixels, whether it is in front of the camera, and its on-screen radius in pixels.
  function screenOf(b, out) {
    const o = objects.get(b);
    tmp.copy(o.position);
    const dist = tmp.distanceTo(camera.position);
    tmp.project(camera);
    const front = tmp.z < 1;
    const nx = front ? tmp.x : -tmp.x, ny = front ? tmp.y : -tmp.y;
    out.nx = nx; out.ny = ny; out.front = front;
    out.px = (nx * 0.5 + 0.5) * innerWidth; out.py = (-ny * 0.5 + 0.5) * innerHeight;
    out.r = (b.radius / dist) * (innerHeight / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return out;
  }
  const sc = {};

  return {
    renderer, dom: renderer.domElement,
    // Leave the system: remove what was added and free everything on the graphics card, but keep the renderer
    dispose() {
      removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextrestored', restoreSky);
      scene.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [].concat(o.material || [])) m.dispose();   // the noise block and glow texture are shared between systems and kept
      });
      scene.background?.dispose?.();
      bracket.style.display = 'none'; warpFx.style.display = 'none';
    },
    snap() { camInit = false; camYaw = camPitch = 0; centering = false; },
    // Swing the camera back behind the ship (C key). Looking around again takes over.
    centerCamera() { camYaw = Math.atan2(Math.sin(camYaw), Math.cos(camYaw)); centering = true; },   // wrapped: shortest way back
    zoom(wheel) { zoom = clamp(zoom * Math.exp(wheel * VIEW.ZOOM_SENS), VIEW.ZOOM_MIN, VIEW.ZOOM_MAX); },
    // Which body is under a click? The nearest one on screen within a forgiving radius, or null.
    pick(sim, cx, cy) {
      let best = null, bestD = Infinity;
      let onDisk = false, depth = Infinity;
      for (const b of objects.keys()) {
        screenOf(b, sc);
        if (!sc.front) continue;
        const d = Math.hypot(sc.px - cx, sc.py - cy), dist = objects.get(b).position.distanceTo(camera.position);
        // A disk under the cursor wins, the nearest one first (so nothing is picked through another); else the closest dot
        if (d <= sc.r) { if (!onDisk || dist < depth) { onDisk = true; depth = dist; best = b.id; } }
        else if (!onDisk && d < 30 && d < bestD) { best = b.id; bestD = d; }
      }
      return best;
    },
    // alpha: how far we are between the previous and current simulation step (0..1)
    render(sim, alpha, dt, look) {
      const s = sim.ship, p = sim.prev;
      for (const [b, m, light] of companions) { m.position.set(b.prev.x + (b.x - b.prev.x) * alpha, b.prev.y + (b.y - b.prev.y) * alpha, b.prev.z + (b.z - b.prev.z) * alpha); if (light) light.position.copy(m.position); }
      for (const [b, m] of meshes) m.position.set(b.prev.x + (b.x - b.prev.x) * alpha, b.prev.y + (b.y - b.prev.y) * alpha, b.prev.z + (b.z - b.prev.z) * alpha);
      // Turn each body on its tilted axis; minus, because the orbits run that way round
      for (const [b, m] of meshes) m.quaternion.copy(leans.get(b)).multiply(turn.setFromAxisAngle(UP, -spinAngle(b.spin, sim.worldT)));
      // Where the star and any body that could shade it are, seen from each planet's centre
      for (const [b, m] of meshes) {
        const shade = m.material.userData.shade;
        if (!shade) continue;
        shade.uStar.value.copy(m.position).negate();   // the star is at the origin
        shade.uStarRadius.value = star.radius;
        const casters = casting.get(b);
        shade.uCasters.value = casters.length;
        casters.forEach((c, i) => {
          const at = meshes.get(c).position;
          shade.uCaster.value[i].set(at.x - m.position.x, at.y - m.position.y, at.z - m.position.z, c.radius);
        });
      }
      turnBelt(sim.worldT);
      for (const [line, parent] of moonLines) line.position.copy(meshes.get(parent).position);
      const x = p.x + (s.x - p.x) * alpha, y = p.y + (s.y - p.y) * alpha, z = p.z + (s.z - p.z) * alpha;
      const yaw = p.yaw + (s.yaw - p.yaw) * alpha, pitch = p.pitch + (s.pitch - p.pitch) * alpha;
      ship.position.set(x, y, z);
      ship.quaternion.setFromEuler(euler.set(pitch, yaw, 0, 'YXZ'));
      const speed = speedOf(sim);
      const ap = sim.autopilot;
      warpLevel += ((sim.warping ? Math.min(1, speed / 2000) : 0) - warpLevel) * ease(4, dt);
      charge += ((ap && ap.mode === 'warp' && ap.phase !== 'align' ? 1 : 0) - charge) * ease(3, dt);
      glow.visible = charge > 0.02;
      glow.scale.set(0.4 + charge * 0.8, 0.4 + charge * 0.8, 0.5 + charge * 0.6 + warpLevel * 3);
      glow.material.opacity = 0.9 * charge;
      scroll = (scroll + dt * 1.5) % 1;
      streakLines.visible = warpLevel > 0.02;
      streakLines.position.copy(ship.position); streakLines.quaternion.copy(ship.quaternion);
      streakMat.opacity = 0.45 * warpLevel;
      for (let i = 0; i < streaks.length; i++) {
        const k = streaks[i], sx = Math.cos(k.a) * k.r, sy = Math.sin(k.a) * k.r, sz = ((k.z + scroll) % 1) * 300 - 200;
        streakAttr.array.set([sx, sy, sz, sx, sy, sz + 4 + warpLevel * 18], i * 6);
      }
      streakAttr.needsUpdate = true;
      dust.visible = warpLevel < 0.5;   // at warp speed the dust would only flicker
      warpFx.style.display = warpLevel > 0.02 ? 'block' : 'none';
      warpFx.style.opacity = warpLevel.toFixed(2);

      // Free-look: left-drag orbits the camera around the ship; it stays where left, relative to the ship (VIEW.RECENTER)
      if (look.active) { centering = false; camYaw += look.dyaw; camPitch = clamp(camPitch + look.dpitch, -cfg.MAX_PITCH, cfg.MAX_PITCH); }   // controls already hands us signed deltas (drag left = positive yaw = look left)
      else {
        if (wasLooking) camYaw = Math.atan2(Math.sin(camYaw), Math.cos(camYaw));   // shortest way back
        const rate = centering ? VIEW.CENTER_RATE : VIEW.RECENTER;
        if (rate > 0) { const k = ease(rate, dt); camYaw -= camYaw * k; camPitch -= camPitch * k; }
      }
      wasLooking = look.active;
      camQ.setFromEuler(euler.set(camPitch, camYaw, 0, 'YXZ')).premultiply(ship.quaternion);
      lookFwd.set(0, 0, -1).applyQuaternion(camQ);
      want.set(0, 4, 11 + Math.min(speed * 0.12, 40)).multiplyScalar(zoom * shipScale).applyQuaternion(camQ);
      if (!camInit) { camRel.copy(want); camInit = true; }
      camRel.lerp(want, ease(6, dt));
      camera.position.set(x + camRel.x, y + camRel.y, z + camRel.z);
      camera.up.set(0, 1, 0);
      const ahead = 12 * zoom * shipScale;   // scales with zoom so the ship keeps its place on screen
      camera.lookAt(x + lookFwd.x * ahead, y + lookFwd.y * ahead, z + lookFwd.z * ahead);
      const fov = 60 + Math.min(speed / VIEW.SPEED_FEEL_REF, 1.8) * 12 + warpLevel * VIEW.WARP_FOV;
      if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * ease(4, dt); camera.updateProjectionMatrix(); }

      for (const w of wormholes) w.update(camera, sim.t);
      // Dots are placed relative to the camera, so they stay steady millions of units out
      dots.position.copy(camera.position);
      bodies.forEach((b, i) => {
        const o = objects.get(b).position;
        dotAttr.array.set([o.x - camera.position.x, o.y - camera.position.y, o.z - camera.position.z], i * 3);
      });
      dotAttr.needsUpdate = true;

      // Sky follows the camera; dust wraps around the ship
      sky.position.copy(camera.position);
      dust.position.set(x, y, z);
      // Dust shows the ship's own motion: what a planet carries it by is taken out
      const cp = sim.carriedPrev, cn = sim.carried;
      const ox = x - (cp.x + (cn.x - cp.x) * alpha), oy = y - (cp.y + (cn.y - cp.y) * alpha), oz = z - (cp.z + (cn.z - cp.z) * alpha);
      const da = dustAttr.array, S = VIEW.DUST_CELL;
      for (let i = 0; i < VIEW.DUST_COUNT; i++) {
        da[i * 3]     = (((dustBase[i * 3]     - ox) % S) + S) % S - S / 2;
        da[i * 3 + 1] = (((dustBase[i * 3 + 1] - oy) % S) + S) % S - S / 2;
        da[i * 3 + 2] = (((dustBase[i * 3 + 2] - oz) % S) + S) % S - S / 2;
      }
      dustAttr.needsUpdate = true;
      camera.updateMatrixWorld();
      const ti = targetInfo(sim);
      if (!ti) bracket.style.display = 'none';
      else {
        screenOf(ti.body, sc);
        const onScreen = sc.front && Math.abs(sc.nx) <= 1 && Math.abs(sc.ny) <= 1;
        let px = sc.px, py = sc.py, size = Math.max(36, sc.r * 2 + 14);
        if (!onScreen) {   // off screen or behind: park a marker on the edge, pointing the way
          const k = 0.92 / Math.max(Math.abs(sc.nx), Math.abs(sc.ny), 1e-6);
          px = (sc.nx * k * 0.5 + 0.5) * innerWidth; py = (-sc.ny * k * 0.5 + 0.5) * innerHeight; size = 26;
        }
        bracket.className = onScreen ? '' : 'edge';
        bracket.style.display = 'block';
        bracket.style.width = bracket.style.height = size + 'px';
        bracket.style.transform = `translate(${px - size / 2}px, ${py - size / 2}px)`;
        blabel.textContent = `${ti.body.name}  ${fmtDistance(ti.range, cfg.UNITS_PER_AU)}`;
        const flip = px > innerWidth * 0.6;   // keep the label on screen
        blabel.style.left = flip ? 'auto' : '100%'; blabel.style.right = flip ? '100%' : 'auto';
        blabel.style.marginLeft = flip ? '0' : '6px'; blabel.style.marginRight = flip ? '6px' : '0';
      }
      renderer.render(scene, camera);
    },
  };
}
