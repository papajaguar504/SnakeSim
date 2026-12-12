// All tuning numbers live here. Units are arbitrary "units", seconds, and radians.
// CONFIG is read by the simulation (core/). VIEW is only used by drawing and input code.
export const CONFIG = Object.freeze({
  STEP: 1 / 60,            // fixed simulation step, seconds
  MAX_STEPS_PER_FRAME: 5,  // catch-up limit after a slow frame
  R: 200000,               // radius of the playable space (placeholder scale, Backlog Q3)
  THRUST: 133,             // forward acceleration, units/s^2 (scaled 3.33x with MAX_SPEED so acceleration time is unchanged)
  REVERSE: 0.5,            // reverse thrust as a share of forward thrust
  STRAFE: 0.8,             // sideways thrust as a share of forward thrust
  MAX_SPEED: 100,          // top normal speed, units/s
  BOOST: 1.8,              // Shift multiplier on thrust and top speed
  CRUISE_SPEED: 500,       // units/s while cruising: the drive for local trips (Commander, 2026-12-12)
  CRUISE_EASE: 1,          // how fast cruise speed builds
  DROPOUT: 2,              // how fast excess speed is shed after leaving cruise
  DRAG: 0.9,               // how fast the ship slows when you let go
  TURN_RATE: 1.5,          // radians/s at full key press
  TURN_EASE: 7,            // higher = snappier turning
  AD_TURN: 0.4,            // A/D turn rate while thrusting, share of TURN_RATE
  MAX_PITCH: 1.45,         // just under 90 degrees
  COLLISIONS: true,        // ship cannot enter planets or the star (tests switch this off to fly through the middle)
  COLLIDE_MARGIN: 20,      // how far above a body's surface the ship stops, units
  SPAWN_GAP: 6000,         // how far from the first planet the ship starts
  ORBIT_A0: 40000,         // reference orbit radius for the period rule
  ORBIT_T0: 3000,          // orbital period (seconds) at ORBIT_A0; period grows as radius^1.5, like Kepler's third law. Planets move at roughly 50 to 100 units/s.
  ORBIT_MAX_FRAC: 0.8,     // outermost orbit as a share of R
  UNITS_PER_AU: 40000,     // what the Details window calls 1 AU. A stand-in until the system rework sets real distances
  AP_STOP_MIN: 500,        // autopilot stops at least this far above a surface
  AP_STOP_FRAC: 0.5,       // ...or this share of the body's radius, whichever is larger
  AP_CRUISE_DIST: 2500,    // autopilot drops out of cruise this far from its stopping point
  AP_GAIN: 0.8,            // approach: speed toward the target (in its own frame) = gain * distance left
  AP_APPROACH_SPEED: 250,  // ...but never faster than this, units/s
  AP_BACK_SPEED: 30,       // if too close, back off at most this fast
  AP_EASE: 3,              // how quickly the ship's velocity settles onto the autopilot's wanted velocity, per second
  AP_TURN: 1.5,            // autopilot turn rate, radians/s
  AP_ALIGN: 0.35,          // only drive when within this angle of the target (radians)
  ORBIT_RINGS: Object.freeze({ low: 1.06, medium: 4.2, high: 6.6 }),   // distance from the body's centre, in body radii (like LEO, GPS, GEO)
  ORBIT_FLOOR: 100,        // no ring is closer to the surface than this
  ORBIT_DENSITY: Object.freeze({ rocky: 1, gas: 0.25, star: 0.25 }),
  ORBIT_REF_RADIUS: 500,   // speed anchor: a low orbit of a rocky planet this big...
  ORBIT_REF_SPEED: 90,     // ...is flown at this speed, units/s. Others follow v = sqrt(mu / r).
  AP_ORBIT_BLEND: 1000,    // the sideways motion fades in over this distance as the ship nears its orbit
  AP_ARRIVE: 30,           // within this distance of the stopping point counts as arrived (autopilot then holds station)
  // Warp: the drive for long trips (Alcubierre-style, an approved departure; see docs/vault/Science-Audit.md). Tuned for today's small system.
  WARP_SPOOL: 2,           // seconds to charge after lining up
  WARP_SPEED: 3000,        // top warp speed, units/s; research is to raise it, up to 6000 at end game (Commander, 2026-12-12)
  WARP_ACCEL: 1.2,         // warp speed grows by this exponential rate, per second
  WARP_DECEL: 0.8,         // near the end: speed = this * distance left
  WARP_EXIT: 500,          // drop out of warp this far before the stopping point
  WARP_MIN: 3000,          // closer than this, do not warp: just fly there
  WARP_ALIGN: 0.05,        // charge only when facing the target this closely, radians
  WARP_LEVELS: [1, 10, 100, 1000],   // time-warp multipliers for the world (the ship's own physics never speeds up)
});

export const VIEW = Object.freeze({
  LOOK_SENS: 0.005,        // radians per pixel of mouse drag
  RECENTER: 0,             // free-look camera easing back behind the ship (0 = stays where the pilot leaves it)
  CENTER_RATE: 6,          // how fast the C key swings the camera back behind the ship
  ZOOM_MIN: 0.6,           // closest and farthest camera distance, as a multiple of the normal one
  ZOOM_MAX: 12,
  ZOOM_SENS: 0.0015,       // zoom per wheel pixel (one notch of a normal mouse is about 16 percent)
  WARP_FOV: 16,            // extra field of view at full warp, degrees (a mild stretch)
  STREAK_COUNT: 160,
  SKY_RADIUS: 4e5,
  SKY_STARS: 1500,
  DUST_COUNT: 700,
  DUST_CELL: 1200,
  CAMERA_FAR: 1e6,
});
