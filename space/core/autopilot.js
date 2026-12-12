// Fly-to autopilot: pure maths, no state. Given the ship, the target body and the target's velocity, it returns what a
// pilot would do. sim.js decides when it runs and when it cancels. Flow: turn to face the target, cruise while far,
// then (inside AP_CRUISE_DIST) fly in the TARGET'S frame: velocity = the target's velocity plus a closing speed that
// shrinks with the distance left. That is why it can park beside a planet that is itself moving at ship speed, and
// it keeps holding station there (backing off gently if too close) until the pilot takes over.
import { gm, EARTH_PER_SUN, AU_KM, orbitalFloorKm } from './science.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// How far above the surface the autopilot stops. Bigger bodies get a bigger gap.
export function stopRange(body, c) { return Math.max(c.AP_STOP_MIN, body.radius * c.AP_STOP_FRAC); }

// The orbital floor in units, or null for the star.
export function floorRange(body, c) {
  const km = orbitalFloorKm(body, c);
  return km === null ? null : km * c.UNITS_PER_AU / AU_KM;
}

// How far above the surface a ring is. ring: 'low', 'medium' or 'high'. Low is the orbital floor; no ring is below it.
export function orbitRange(body, c, ring = 'medium') {
  const floor = floorRange(body, c), ringRange = body.radius * (c.ORBIT_RINGS[ring] - 1);
  if (floor === null) return Math.max(c.ORBIT_FLOOR, ringRange);
  return ring === 'low' ? floor : Math.max(floor, ringRange);
}

// Speed around the body on that ring: the real orbital speed sqrt(GM / r), sped up so it can be seen, and capped.
export function orbitSpeed(body, c, ring = 'medium', starMass = 1) {
  const suns = body.kind === 'star' ? starMass : body.def.massE * EARTH_PER_SUN;
  return Math.min(c.ORBIT_SPEED_MAX, c.ORBIT_SPEEDUP * Math.sqrt(gm(suns, c.UNITS_PER_AU) / (body.radius + orbitRange(body, c, ring))));
}

// How far above the surface the autopilot ends up: on the ring when orbiting, else at the stopping gap.
export function endRange(body, c, mode, ring = 'medium') { return mode === 'orbit' ? orbitRange(body, c, ring) : stopRange(body, c); }

// How long a warp over this many units takes, in seconds (not counting lining up and charging).
export function warpSeconds(distance, c) {
  return Math.min(c.WARP_MAX_SECONDS, c.WARP_SECONDS * (distance / c.UNITS_PER_AU) ** c.WARP_TIME_EXP);
}

// One step of warp: line up, charge, then travel. a = { phase, charge, speed } is updated in place.
// Returns { input, vel }: vel is set only while travelling and is applied at once. a.phase 'done' means drop out.
export function warpControl(a, s, body, bodyVel, c) {
  const dx = body.x - s.x, dy = body.y - s.y, dz = body.z - s.z, d = Math.hypot(dx, dy, dz) || 1e-9;
  const left = d - body.radius - endRange(body, c, a.then, a.ring);
  const wantYaw = Math.atan2(-dx, -dz), wantPitch = clamp(Math.asin(clamp(dy / d, -1, 1)), -c.MAX_PITCH, c.MAX_PITCH);
  const yawErr = wrap(wantYaw - s.yaw), pitchErr = wantPitch - s.pitch, maxTurn = c.AP_TURN * c.STEP;
  const input = { steerYaw: clamp(yawErr * 0.2, -maxTurn, maxTurn), steerPitch: clamp(pitchErr * 0.2, -maxTurn, maxTurn) };
  if (a.phase === 'align' && Math.hypot(yawErr, pitchErr) <= c.WARP_ALIGN) a.phase = 'charge';
  if (a.phase === 'charge') { a.charge += c.STEP; if (a.charge >= c.WARP_SPOOL) a.phase = 'travel'; }
  if (a.phase !== 'travel') return { input, vel: null };
  if (left <= c.WARP_EXIT) { a.phase = 'done'; return { input, vel: null }; }
  if (!a.rate) {   // speed up exponentially over the first half, slow the same way over the second, in the time the trip should take
    a.rate = (Math.log(1 + left / (2 * c.WARP_START)) + Math.log(left / (2 * c.WARP_EXIT))) / warpSeconds(left, c);
    a.travelled = 0;
  }
  a.speed = a.rate * Math.min(a.travelled + c.WARP_START, left);
  a.travelled += a.speed * c.STEP;
  return { input, vel: { x: bodyVel.x + dx / d * a.speed, y: bodyVel.y + dy / d * a.speed, z: bodyVel.z + dz / d * a.speed } };
}

// Align to: keep the nose on the body, following it as it moves. No thrust and no velocity of its own; sim.js keeps the
// speed the ship already has and points it along the nose.
export function alignControl(s, body, c) {
  const dx = body.x - s.x, dy = body.y - s.y, dz = body.z - s.z, d = Math.hypot(dx, dy, dz) || 1e-9;
  const wantPitch = clamp(Math.asin(clamp(dy / d, -1, 1)), -c.MAX_PITCH, c.MAX_PITCH);
  const yawErr = wrap(Math.atan2(-dx, -dz) - s.yaw), pitchErr = wantPitch - s.pitch, maxTurn = c.AP_TURN * c.STEP;
  const done = Math.hypot(yawErr, pitchErr) <= c.ALIGN_DONE;
  const turn = (err) => (done ? err : clamp(err * 0.2, -maxTurn, maxTurn));   // the last sliver is closed in one go
  return { done, input: { steerYaw: turn(yawErr), steerPitch: turn(pitchErr) } };
}

// bodyVel: the target's velocity in units per ship-second. Returns { arrived, input, vel }.
// vel is the velocity the ship should settle onto (only in the approach and hold phase).
export function autopilotControl(s, body, bodyVel, c, mode = 'approach', ring = 'medium', starMass = 1) {
  const dx = body.x - s.x, dy = body.y - s.y, dz = body.z - s.z, d = Math.hypot(dx, dy, dz) || 1e-9;
  const orbit = mode === 'orbit';
  const r = (d - body.radius) - endRange(body, c, mode, ring);   // distance left to travel (negative = too close)

  // Aim: turn at a limited rate toward the target
  const wantYaw = Math.atan2(-dx, -dz), wantPitch = Math.asin(clamp(dy / d, -1, 1));
  const yawErr = wrap(wantYaw - s.yaw), pitchErr = wantPitch - s.pitch, maxTurn = c.AP_TURN * c.STEP;
  const input = { steerYaw: clamp(yawErr * 0.2, -maxTurn, maxTurn), steerPitch: clamp(pitchErr * 0.2, -maxTurn, maxTurn) };
  const aligned = Math.hypot(yawErr, pitchErr) <= c.AP_ALIGN;

  if (r > c.AP_CRUISE_DIST) {
    if (aligned) input.cruise = true;       // far away: only cruise once facing the target
    return { arrived: false, input, vel: null };
  }
  const closing = clamp(c.AP_GAIN * r, -c.AP_BACK_SPEED, c.AP_APPROACH_SPEED);
  const ux = dx / d, uy = dy / d, uz = dz / d;
  let vx = bodyVel.x + ux * closing, vy = bodyVel.y + uy * closing, vz = bodyVel.z + uz * closing;
  if (orbit) {
    // Circle the target: sideways around it (a circle of latitude, turning the way the planets turn), fading in as we arrive
    let tx = uz, tz = -ux;                      // horizontal, perpendicular to the line to the target (up x outward, mirrored)
    const tl = Math.hypot(tx, tz);
    if (tl < 1e-6) { tx = 1; tz = 0; } else { tx /= tl; tz /= tl; }
    const speed = orbitSpeed(body, c, ring, starMass), w = clamp(1 - r / c.AP_ORBIT_BLEND, 0, 1) * speed;
    vx += tx * w; vz += tz * w;
    // The velocity lags the turning circle by 1/AP_EASE seconds, which would carry the ship wide: aim that much inward
    const inward = w * w / (d * c.AP_EASE);
    vx += ux * inward; vy += uy * inward; vz += uz * inward;
    if (w > speed * 0.5) {           // nose along the direction of travel once we are circling
      const ay = Math.atan2(-tx, -tz), yErr = wrap(ay - s.yaw);
      input.steerYaw = clamp(yErr * 0.2, -maxTurn, maxTurn); input.steerPitch = clamp(-s.pitch * 0.2, -maxTurn, maxTurn);
    }
  }
  return { arrived: Math.abs(r) <= c.AP_ARRIVE, input, vel: { x: vx, y: vy, z: vz } };
}
