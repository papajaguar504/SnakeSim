// Fly-to autopilot: pure maths, no state. Given the ship, the target body and the target's velocity, it returns what a
// pilot would do. sim.js decides when it runs and when it cancels. Flow: turn to face the target, cruise while far,
// then (inside AP_CRUISE_DIST) fly in the TARGET'S frame: velocity = the target's velocity plus a closing speed that
// shrinks with the distance left. That is why it can park beside a planet that is itself moving at ship speed, and
// it keeps holding station there (backing off gently if too close) until the pilot takes over.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// How far above the surface the autopilot stops. Bigger bodies get a bigger gap.
export function stopRange(body, c) { return Math.max(c.AP_STOP_MIN, body.radius * c.AP_STOP_FRAC); }

// bodyVel: the target's velocity in units per ship-second. Returns { arrived, input, vel }.
// vel is the velocity the ship should settle onto (only in the approach and hold phase).
export function autopilotControl(s, body, bodyVel, c) {
  const dx = body.x - s.x, dy = body.y - s.y, dz = body.z - s.z, d = Math.hypot(dx, dy, dz) || 1e-9;
  const r = (d - body.radius) - stopRange(body, c);      // distance left to travel (negative = too close)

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
  return {
    arrived: Math.abs(r) <= c.AP_ARRIVE, input,
    vel: { x: bodyVel.x + ux * closing, y: bodyVel.y + uy * closing, z: bodyVel.z + uz * closing },
  };
}
