// The simulation: pure, deterministic, no three.js and no DOM.
// Same seed + same inputs + same number of steps = same result.
import { CONFIG } from './config.js';
import { createWorld, advanceBodies, bodyVelocity } from './world.js';
import { sphereOfInfluence, EARTH_PER_SUN } from './science.js';
import { autopilotControl, warpControl, alignControl, endRange, floorRange, orbitRange, orbitSpeed } from './autopilot.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// record and wormholes: a galaxy system and its wormholes (core/galaxy.js, core/wormholes.js); without them, one system from its seed.
export function createSim(seed, cfg = CONFIG, record = null, wormholes = [], index = null) {
  const sim = {
    seed, cfg, index,             // index: the system's place in the galaxy, or null for one made from a bare seed
    jump: null,                   // { to, toName, phase: 'travel' | 'transition', t } while jumping through a wormhole, else null
    worldVersion: 0,              // goes up when the world is replaced (a jump), so the shell knows to rebuild what it draws
    t: 0,                         // ship time in seconds (never warped)
    target: null,                 // id of the selected body (0 = star), or null
    autopilot: null,              // { target, mode, arrived } while flying to a body on its own, else null
    warping: false,               // true while actually travelling in warp
    worldT: 0,                    // world time in seconds: drives the planets
    carried: { x: 0, y: 0, z: 0 }, carriedPrev: { x: 0, y: 0, z: 0 },   // distance moved along with a body
    world: createWorld(seed, cfg, record, wormholes),
    ship: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, yawVel: 0, pitchVel: 0 },
    prev: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 },   // last step's pose, for smooth drawing between steps
  };
  resetShip(sim);
  return sim;
}

// The body the ship is moving with: the one with the smallest sphere of influence around it (a moon before its planet),
// or null in open space, where the star is the reference. Simplified: the ship is carried along, gravity does not pull it.
export function frameBody(sim) {
  const s = sim.ship, bodies = sim.world.bodies, star = sim.world.system.star.mass;
  let best = null, bestR = Infinity;
  for (const b of bodies) {
    if (!b.def) continue;
    const parent = bodies[b.parent];
    const r = sphereOfInfluence(b.def.a, b.def.massE, parent.def ? parent.def.massE : star / EARTH_PER_SUN);
    if (r < bestR && Math.hypot(s.x - b.x, s.y - b.y, s.z - b.z) < r) { best = b; bestR = r; }
  }
  return best;
}

// The body flying is being measured against right now (as of the last step, stop or reset).
export const currentFrame = (sim) => (sim.frame.id === null ? null : sim.world.bodies[sim.frame.id]);

// That body's velocity, in units per second.
function frameVelocity(sim, body) {
  if (!body) return { x: 0, y: 0, z: 0 };
  return bodyVelocity(sim.world.bodies, body, sim.worldT);
}

// Match the ship to whatever it is moving with: at rest relative to it.
function rest(sim) {
  const body = frameBody(sim), v = frameVelocity(sim, body);
  sim.ship.vx = v.x; sim.ship.vy = v.y; sim.ship.vz = v.z;
  sim.frame = { id: body ? body.id : null, v };
}

// Put the ship at rest. With no pose it goes to the home spawn: on the star side of the home planet, facing it.
export function resetShip(sim, pose) {
  if (!pose) {
    const p = sim.world.bodies[sim.world.home], d = Math.hypot(p.x, p.y, p.z) || 1, c = sim.cfg;
    if (!p.def) {   // a system with no planet (a blue giant, usually): at rest in open space, facing the star
      const gap = Math.max(c.SPAWN_MIN, p.radius * c.SPAWN_RADII);
      return resetShip(sim, { x: p.x + gap, y: p.y, z: p.z, yaw: Math.PI / 2, pitch: 0 });
    }
    const ux = p.x / d, uy = p.y / d, uz = p.z / d;
    // Start inside the home planet's sphere of influence, so the ship is moving with it
    const soi = sphereOfInfluence(p.def.a, p.def.massE, sim.world.system.star.mass / EARTH_PER_SUN);
    const gap = Math.min(Math.max(c.SPAWN_MIN, p.radius * c.SPAWN_RADII), Math.max(soi * 0.8, (p.radius + soi) / 2)), up = gap * 0.05;
    const x = p.x - ux * gap, y = p.y - uy * gap + up, z = p.z - uz * gap;
    const dx = p.x - x, dy = p.y - y, dz = p.z - z;
    pose = { x, y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.asin(dy / Math.hypot(dx, dy, dz)) * 0.5 };
  }
  sim.autopilot = null;
  sim.warping = false;
  if (sim.jump?.phase === 'travel') sim.jump = null;   // taking the ship back (the Home key) cancels a jump not yet begun
  Object.assign(sim.ship, { x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw || 0, pitch: pose.pitch || 0, yawVel: 0, pitchVel: 0 });
  rest(sim);
  Object.assign(sim.prev, { x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw || 0, pitch: pose.pitch || 0 });
}

// The start of a game (and the Home key): already circling the home planet in low orbit, on its sunlit side,
// nose along the direction of travel. A space station is to be the start later (docs/vault/Backlog.md).
export function newGame(sim) {
  if (sim.jump?.phase === 'transition') return;   // the Home key is ignored while the jump carries the ship
  const c = sim.cfg, p = sim.world.bodies[sim.world.home], h = Math.hypot(p.x, p.z) || 1;
  if (!p.def) return resetShip(sim);   // no planet to circle: see resetShip
  const ux = p.x / h, uz = p.z / h, r = p.radius + orbitRange(p, c, 'low');   // (ux, uz): from the star out to the planet
  const tx = uz, tz = -ux;                                                     // the way the autopilot circles
  resetShip(sim, { x: p.x - ux * r, y: p.y, z: p.z - uz * r, yaw: Math.atan2(-tx, -tz), pitch: 0 });
  const v = orbitSpeed(p, c, 'low', sim.world.system.star.mass);
  sim.ship.vx += tx * v; sim.ship.vz += tz * v;
  sim.autopilot = { target: p.id, mode: 'orbit', ring: 'low', arrived: true };
}

// Select the next body in the list (planets, moons, asteroid, companion stars, then the star), then none, then the first planet again.
export function cycleTarget(sim) {
  const ids = sim.world.bodies.filter((b) => b.id !== 0).map((b) => b.id).concat(0);   // companion stars come after the planets, the main star last
  const i = sim.target === null ? -1 : ids.indexOf(sim.target);
  sim.target = i + 1 >= ids.length ? null : ids[i + 1];
}

export function setTarget(sim, id) {
  sim.target = sim.world.bodies.some((b) => b.id === id) ? id : null;
}

// Range (distance to the surface, never below 0) and bearing (angle between the nose and the target, in radians) of the selected body.
export function targetInfo(sim) {
  const b = sim.target === null ? null : sim.world.bodies.find((x) => x.id === sim.target);
  if (!b) return null;
  const s = sim.ship, dx = b.x - s.x, dy = b.y - s.y, dz = b.z - s.z, d = Math.hypot(dx, dy, dz) || 1e-9;
  const f = heading(s.yaw, s.pitch).fwd;
  const cos = Math.max(-1, Math.min(1, (f.x * dx + f.y * dy + f.z * dz) / d));
  return { body: b, range: Math.max(0, d - b.radius), bearing: Math.acos(cos) };
}

// Warp is a direct shot: once travelling, no order, stop or flying input touches it until it drops out by itself.
// (A technology to drop out early is to be researched later: docs/vault/Backlog.md.)
export function stopShip(sim) { if (sim.warping) return; rest(sim); sim.autopilot = null; }

// Hand the controls back to the pilot. The ship keeps its speed and the target stays selected.
export function cancelAutopilot(sim) { if (!sim.warping) sim.autopilot = null; }

// Every order to go somewhere: `then` is what to do there ('approach' or 'orbit'). Farther than `warpOver` units
// from where the ship will end up, it warps most of the way first. Returns false if nothing is selected.
function engage(sim, then, ring, warpOver) {
  if (sim.warping || sim.target === null) return false;
  const b = sim.world.bodies.find((x) => x.id === sim.target), s = sim.ship, c = sim.cfg;
  if (b.kind === 'wormhole' && then === 'orbit') return false;   // a wormhole is flown to, not circled (Commander, 2026-12-16)
  // The order keeps its own body: selecting something else afterwards only looks at it (Commander, 2026-12-12).
  // A new ring round the same body stays in the plane already being flown
  const plane = sim.autopilot?.target === sim.target ? sim.autopilot.plane : undefined;
  const ap = sim.autopilot = { target: sim.target, mode: then, arrived: false, ring, plane };
  if (Math.hypot(b.x - s.x, b.y - s.y, b.z - s.z) - b.radius - endRange(b, c, then, ring) > warpOver) {
    Object.assign(ap, { mode: 'warp', then, phase: 'align', charge: 0, speed: 0 });
  }
  return true;
}

// Face the selected body and keep facing it, at whatever speed the ship already has. It never speeds up or slows down.
// While travelling in warp this does nothing, and the target stays as it was.
export function engageAlign(sim, id = sim.target) {
  if (sim.warping || id === null) return false;
  setTarget(sim, id);
  if (sim.target === null) return false;
  sim.autopilot = { target: sim.target, mode: 'align', arrived: false };
  return true;
}

// Warp to the selected body, then hold station there. Too close to warp: just fly.
export function engageWarp(sim) { return engage(sim, 'approach', undefined, sim.cfg.WARP_MIN); }

// Fly to the selected body at cruise speed and hold station. Never warps, however far (Commander, 2026-12-12).
export function engageAutopilot(sim) { return engage(sim, 'approach', undefined, Infinity); }

// Fly to the selected body and then circle it.
export function engageOrbit(sim, ring = 'medium') { return engage(sim, 'orbit', ring, sim.cfg.AUTO_WARP_MIN); }

// Jump to the selected wormhole: warp to it (or fly, if close), then the transition begins. Returns false if it is not a wormhole.
// Taking the controls or the Home key before the ship arrives cancels it; once warp has begun there is no abort (the warp rule).
export function engageJump(sim) {
  const b = sim.target === null ? null : sim.world.bodies[sim.target];
  if (!b || b.kind !== 'wormhole' || sim.jump || sim.warping) return false;
  if (!engage(sim, 'approach', undefined, sim.cfg.WARP_MIN)) return false;
  sim.jump = { to: b.wormhole.to, toName: b.wormhole.toName, id: b.id, phase: 'travel', t: 0 };
  return true;
}

// The transition is over when it has lasted the least time AND the next system is loaded (what core/wormholes.js loadSystem returns).
// Then the world is replaced and the ship put at rest outside the partner wormhole, the one that leads back, facing the star.
export function finishJump(sim, loaded) {
  const j = sim.jump;
  if (!j || j.phase !== 'transition' || !loaded || loaded.index !== j.to || j.t < sim.cfg.JUMP.minSeconds) return false;
  const from = sim.index;
  Object.assign(sim, { seed: loaded.seed, index: loaded.index, world: createWorld(loaded.seed, sim.cfg, loaded.record, loaded.wormholes),
    worldT: 0, target: null, autopilot: null, warping: false, jump: null, carried: { x: 0, y: 0, z: 0 }, carriedPrev: { x: 0, y: 0, z: 0 } });
  sim.worldVersion++;
  const w = sim.world.bodies.find((b) => b.kind === 'wormhole' && b.wormhole.to === from);
  if (!w) { newGame(sim); return true; }   // no way back (a system with no partner): start as a new game
  const d = Math.hypot(w.x, w.y, w.z), k = 1 - sim.cfg.JUMP.arriveRadii * w.radius / d;   // the star lies at the origin
  resetShip(sim, { x: w.x * k, y: w.y * k, z: w.z * k, yaw: Math.atan2(w.x, w.z), pitch: Math.asin(-w.y / d) });
  return true;
}

// Any real flying input takes the controls back. Boost is a modifier, so it does not count.
const isManual = (i) => i.thrust || i.reverse || i.side || i.turn || i.pitch || i.cruise || (i.steering && !i.resting) || i.steerYaw || i.steerPitch;

// Direction vectors for a heading. yaw turns about world up, pitch tips the nose.
export function heading(yaw, pitch) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  return {
    fwd:   { x: -cp * sy, y: sp, z: -cp * cy },
    right: { x: cy,       y: 0,  z: -sy },
    up:    { x: sp * sy,  y: cp, z: sp * cy },
  };
}

export function emptyInput() {
  return {
    thrust: 0, reverse: 0,       // W and S, 0 or 1
    side: 0,                     // A/D axis: D = +1, A = -1
    turn: 0, pitch: 0,           // arrow keys / R,F axes: left and up = +1
    cruise: false, boost: false,
    steering: false,             // right mouse button held
    resting: false,              // ...but not moved yet, so it does not take the ship back from the autopilot
    steerYaw: 0, steerPitch: 0,  // mouse steering, radians to add this step
  };
}

export function step(sim, realInput, dt = sim.cfg.STEP) {
  const c = sim.cfg, s = sim.ship, p = sim.prev;
  if (sim.jump?.phase === 'transition') {   // the controls are dead and the ship is held still while the next system loads
    sim.jump.t += dt; sim.t += dt;
    return;
  }
  let input = realInput, apVel = null, warpVel = null, holdSpeed = false;
  if (sim.autopilot) {
    const body = sim.world.bodies.find((b) => b.id === sim.autopilot.target);
    if (!body || (!sim.warping && isManual(realInput))) sim.autopilot = null;   // the pilot took over
    else {
      const vel = bodyVelocity(sim.world.bodies, body, sim.worldT), a = sim.autopilot;
      if (a.mode === 'align') {
        const al = alignControl(s, body, c);
        input = { ...realInput, ...al.input };
        a.arrived = al.done;
        holdSpeed = true;
      } else if (a.mode === 'warp') {
        const w = warpControl(a, s, body, vel, c);
        input = { ...(w.vel || a.phase === 'done' ? emptyInput() : realInput), ...w.input };   // travelling: the controls are dead
        warpVel = w.vel;
        if (a.phase === 'done') {   // drop out: carry on with the order (fly-to or orbit) at approach speed
          const dx = body.x - s.x, dy = body.y - s.y, dz = body.z - s.z, d = Math.hypot(dx, dy, dz), v = Math.min(a.speed, c.AP_APPROACH_SPEED);
          s.vx = vel.x + dx / d * v; s.vy = vel.y + dy / d * v; s.vz = vel.z + dz / d * v;
          a.mode = a.then; sim.warping = false;
        }
      } else {
        const ap = autopilotControl(s, body, vel, c, a, sim.world.system.star.mass);
        a.arrived = ap.arrived;
        input = { ...realInput, ...ap.input };
        apVel = ap.vel;
      }
    }
  }
  const a = sim.autopilot;
  // The jump lasts only while the order to fly to its wormhole does: the pilot taking over, or any other order, ends it
  if (sim.jump && (!a || a.target !== sim.jump.id || (a.mode !== 'approach' && a.mode !== 'warp'))) sim.jump = null;
  else if (sim.jump && a.arrived && a.mode === 'approach') {   // arrived: the transition begins
    sim.jump.phase = 'transition'; sim.jump.t = 0; sim.autopilot = null;
    rest(sim);
    p.x = s.x; p.y = s.y; p.z = s.z; p.yaw = s.yaw; p.pitch = s.pitch;
    return;
  }
  if (sim.warping && !warpVel) {   // warp ended some other way: the bubble collapses, no warp speed is kept
    const sp = Math.hypot(s.vx, s.vy, s.vz);
    if (sp > c.MAX_SPEED) { const k = c.MAX_SPEED / sp; s.vx *= k; s.vy *= k; s.vz *= k; }
  }
  sim.warping = !!warpVel;
  p.x = s.x; p.y = s.y; p.z = s.z; p.yaw = s.yaw; p.pitch = s.pitch;
  const ease = (rate) => 1 - Math.exp(-rate * dt);   // frame-rate independent smoothing

  // Direct steering (right-drag), then keyboard turning
  s.yaw += input.steerYaw;
  s.pitch = clamp(s.pitch + input.steerPitch, -c.MAX_PITCH, c.MAX_PITCH);

  // A/D turn the ship gently while thrusting, unless steering with the mouse; otherwise they strafe
  const adTurns = (input.thrust || input.cruise) && !input.steering;
  const turnIn = clamp(input.turn - (adTurns ? input.side * c.AD_TURN : 0), -1, 1);
  s.yawVel += (turnIn * c.TURN_RATE - s.yawVel) * ease(c.TURN_EASE);
  s.pitchVel += (input.pitch * c.TURN_RATE - s.pitchVel) * ease(c.TURN_EASE);
  s.yaw += s.yawVel * dt;
  s.pitch = clamp(s.pitch + s.pitchVel * dt, -c.MAX_PITCH, c.MAX_PITCH);
  const { fwd, right } = heading(s.yaw, s.pitch);

  // The ship moves with the body whose sphere of influence it is in: carry it as that body's velocity changes. Crossing
  // into or out of a sphere changes no velocity, only what flying is measured against.
  // Align to keeps the one it has until it ends: switching would change the speed it is holding and turn it.
  const body = holdSpeed ? currentFrame(sim) : frameBody(sim), fv = frameVelocity(sim, body), id = body ? body.id : null;
  if (sim.frame.id === id) { s.vx += fv.x - sim.frame.v.x; s.vy += fv.y - sim.frame.v.y; s.vz += fv.z - sim.frame.v.z; }
  sim.frame = { id, v: fv };
  // Manual flight and cruise work on the velocity relative to that body; autopilot and warp give their own.
  const own = !warpVel && (holdSpeed || input.cruise || !apVel);
  if (own) { s.vx -= fv.x; s.vy -= fv.y; s.vz -= fv.z; }

  const boost = input.boost ? c.BOOST : 1;
  const speedBefore = Math.hypot(s.vx, s.vy, s.vz);
  if (warpVel) {
    s.vx = warpVel.x; s.vy = warpVel.y; s.vz = warpVel.z;
  } else if (holdSpeed) {
    // Align to: the speed is kept and goes where the nose points, so the ship does not drift off the line to the body
    s.vx = fwd.x * speedBefore; s.vy = fwd.y * speedBefore; s.vz = fwd.z * speedBefore;
  } else if (input.cruise) {
    // Cruise: velocity eases toward full speed along the nose, so steering curves the whole path
    const k = ease(c.CRUISE_EASE);
    s.vx += (fwd.x * c.CRUISE_SPEED - s.vx) * k;
    s.vy += (fwd.y * c.CRUISE_SPEED - s.vy) * k;
    s.vz += (fwd.z * c.CRUISE_SPEED - s.vz) * k;
  } else if (apVel) {
    // Autopilot approach and hold: velocity settles onto the wanted velocity (the target's own motion plus a closing speed)
    const k = ease(c.AP_EASE);
    s.vx += (apVel.x - s.vx) * k; s.vy += (apVel.y - s.vy) * k; s.vz += (apVel.z - s.vz) * k;
  } else {
    const thrustIn = input.thrust - input.reverse * c.REVERSE;
    const strafeIn = adTurns ? 0 : input.side;
    const fa = thrustIn * c.THRUST * boost * dt, sa = strafeIn * c.THRUST * c.STRAFE * boost * dt;
    s.vx += fwd.x * fa + right.x * sa;
    s.vy += fwd.y * fa + right.y * sa;
    s.vz += fwd.z * fa + right.z * sa;
    const drag = Math.exp(-c.DRAG * dt);
    s.vx *= drag; s.vy *= drag; s.vz *= drag;
    const sp = Math.hypot(s.vx, s.vy, s.vz), maxSpeed = c.MAX_SPEED * boost;
    if (sp > maxSpeed) {
      // Thrust can never push you past the cap (hard clamp). Speed you already carried over the cap, from
      // cruise or from releasing boost, is shed smoothly instead of snapping.
      const limit = speedBefore <= maxSpeed ? maxSpeed : Math.min(sp, maxSpeed + (speedBefore - maxSpeed) * Math.exp(-c.DROPOUT * dt));
      const k = limit / sp;
      s.vx *= k; s.vy *= k; s.vz *= k;
    }
  }
  if (own) { s.vx += fv.x; s.vy += fv.y; s.vz += fv.z; }
  s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;

  // Edge of space: slide along the boundary instead of leaving
  const dist = Math.hypot(s.x, s.y, s.z);
  if (dist > c.R) {
    const nx = s.x / dist, ny = s.y / dist, nz = s.z / dist;
    s.x = nx * c.R; s.y = ny * c.R; s.z = nz * c.R;
    const out = s.vx * nx + s.vy * ny + s.vz * nz;
    if (out > 0) { s.vx -= out * nx; s.vy -= out * ny; s.vz -= out * nz; }
  }
  sim.t += dt;
  sim.worldT += dt;
  advanceBodies(sim.world, sim.worldT);
  const moved = frameVelocity(sim, body);
  if (!warpVel) { s.vx += moved.x - fv.x; s.vy += moved.y - fv.y; s.vz += moved.z - fv.z; }
  sim.frame.v = moved;
  // How far the ship has been carried along, so the picture can show only its own motion
  const was = sim.carried;
  sim.carriedPrev = was;
  sim.carried = { x: was.x + fv.x * dt, y: was.y + fv.y * dt, z: was.z + fv.z * dt };

  // Bodies are solid: push the ship out to just above the surface and remove the speed pointing into it, so it slides along.
  if (c.COLLISIONS && !sim.warping) {   // in warp the ship passes by everything (steering around is in the Backlog)
    for (const b of sim.world.bodies) {
      const dx = s.x - b.x, dy = s.y - b.y, dz = s.z - b.z, d = Math.hypot(dx, dy, dz), minD = b.radius + (floorRange(b, c) ?? c.COLLIDE_MARGIN);   // the orbital floor: there is no landing yet
      if (d >= minD) continue;
      const nx = d > 1e-9 ? dx / d : 0, ny = d > 1e-9 ? dy / d : 1, nz = d > 1e-9 ? dz / d : 0;
      s.x = b.x + nx * minD; s.y = b.y + ny * minD; s.z = b.z + nz * minD;
      const bv = frameVelocity(sim, b);   // speed into a moving body is measured against that body
      const into = (s.vx - bv.x) * nx + (s.vy - bv.y) * ny + (s.vz - bv.z) * nz;
      if (into < 0) { s.vx -= into * nx; s.vy -= into * ny; s.vz -= into * nz; }
    }
  }
}

// Speed relative to whatever the ship is moving with: the number flying is measured in.
export function speedOf(sim) {
  const s = sim.ship, v = frameVelocity(sim, currentFrame(sim));
  return Math.hypot(s.vx - v.x, s.vy - v.y, s.vz - v.z);
}

// Speed against the star.
export function starSpeed(sim) { return Math.hypot(sim.ship.vx, sim.ship.vy, sim.ship.vz); }
export function distFromCenter(sim) { return Math.hypot(sim.ship.x, sim.ship.y, sim.ship.z); }
