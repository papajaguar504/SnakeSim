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
  CRUISE_SPEED: 2000,      // units/s while cruising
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
  ORBIT_T0: 30000,         // orbital period (seconds) at ORBIT_A0; period grows as radius^1.5, like Kepler's third law. Slow on purpose: planets move at about 10 units/s, well under ship speed, so the autopilot can catch and hold them. Use time warp to watch them move.
  ORBIT_MAX_FRAC: 0.8,     // outermost orbit as a share of R
  AP_STOP_MIN: 500,        // autopilot stops at least this far above a surface
  AP_STOP_FRAC: 0.5,       // ...or this share of the body's radius, whichever is larger
  AP_CRUISE_DIST: 2500,    // autopilot drops out of cruise this far from its stopping point
  AP_GAIN: 0.8,            // approach: allowed speed = gain * distance left (units/s per unit)
  AP_TURN: 1.5,            // autopilot turn rate, radians/s
  AP_ALIGN: 0.35,          // only drive when within this angle of the target (radians)
  AP_ARRIVE: 30,           // close enough: autopilot ends within this distance of its stopping point
  WARP_LEVELS: [1, 10, 100, 1000],   // time-warp multipliers for the world (the ship's own physics never speeds up)
});

export const VIEW = Object.freeze({
  LOOK_SENS: 0.005,        // radians per pixel of mouse drag
  RECENTER: 3,             // free-look camera easing back behind the ship (0 = stays)
  SKY_RADIUS: 4e5,
  SKY_STARS: 1500,
  DUST_COUNT: 700,
  DUST_CELL: 1200,
  CAMERA_FAR: 1e6,
});
