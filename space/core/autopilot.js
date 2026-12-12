// Fly-to autopilot: pure maths, no state. Given the ship and the target body it returns the keys a pilot would hold.
// sim.js decides when it runs and when it cancels. Flow: turn to face the target, cruise while far, drop out of
// cruise a set distance out, then slow down smoothly and stop a set distance above the surface.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// How far above the surface the autopilot stops. Bigger bodies get a bigger gap.
export function stopRange(body, c) { return Math.max(c.AP_STOP_MIN, body.radius * c.AP_STOP_FRAC); }

export function autopilotControl(s, body, c) {
  const dx = body.x - s.x, dy = body.y - s.y, dz = body.z - s.z, d = Math.hypot(dx, dy, dz) || 1e-9;
  const r = Math.max(0, d - body.radius) - stopRange(body, c);      // distance left to travel
  if (r <= c.AP_ARRIVE) return { arrived: true, input: {} };

  // Aim: turn at a limited rate toward the target
  const wantYaw = Math.atan2(-dx, -dz), wantPitch = Math.asin(clamp(dy / d, -1, 1));
  const yawErr = wrap(wantYaw - s.yaw), pitchErr = wantPitch - s.pitch, maxTurn = c.AP_TURN * c.STEP;
  const input = { steerYaw: clamp(yawErr * 0.2, -maxTurn, maxTurn), steerPitch: clamp(pitchErr * 0.2, -maxTurn, maxTurn) };

  // Only drive when roughly facing the target
  if (Math.hypot(yawErr, pitchErr) > c.AP_ALIGN) return { arrived: false, input };
  const speed = Math.hypot(s.vx, s.vy, s.vz);
  if (r > c.AP_CRUISE_DIST) input.cruise = true;
  else {
    // Approach: the allowed speed shrinks in proportion to the distance left, so arrival is a smooth slow-down
    const allowed = Math.min(c.MAX_SPEED * 0.95, c.AP_GAIN * r);
    if (speed < allowed) input.thrust = 1;
    else if (speed > allowed * 1.3 + 2) input.reverse = 1;
  }
  return { arrived: false, input };
}
