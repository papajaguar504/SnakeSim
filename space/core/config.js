// All tuning numbers live here. Units are arbitrary "units", seconds, and radians.
// CONFIG is read by the simulation (core/). VIEW is only used by drawing and input code.
export const CONFIG = Object.freeze({
  STEP: 1 / 60,            // fixed simulation step, seconds
  MAX_STEPS_PER_FRAME: 5,  // catch-up limit after a slow frame
  R: 400000000,            // edge of the playable space: far beyond the outermost planet of the biggest system
  UNITS_PER_AU: 2500000,   // scale B (Commander, 2026-12-12): true proportions; one unit is about 60 km
  SPIN_LOCK_AU: 0.45,      // planets closer than this (times the cube root of the star's mass) keep one face to the star
  ROCKY_DAY_HOURS: Object.freeze([10, 40]),   // day lengths of unlocked rocky worlds (Earth 23.9, Mars 24.6)
  GIANT_DAY_HOURS: Object.freeze([10, 17]),   // and of giants (Jupiter 9.9 to Uranus 17.2)
  GIANT_TILT_MAX: 30,      // degrees (Jupiter 3, Saturn 27, Neptune 28)
  FLATTEN_PER_Q: 0.74,     // giants: flattening is about this times spin-to-gravity at mean radius (Jupiter 0.78, Saturn 0.70, Uranus 0.79, Neptune 0.67)
  FLATTEN_MAX: 0.1,        // no giant is squashed more than this (about Saturn's 0.098, the most in the Solar System)
  FLATTEN_SHOWN: 0.005,    // Details gives separate equator and pole radii from this flattening up
  THRUST: 4.45,            // forward acceleration, units/s^2 (scaled with MAX_SPEED so acceleration time is unchanged)
  REVERSE: 0.5,            // reverse thrust as a share of forward thrust
  STRAFE: 0.8,             // sideways thrust as a share of forward thrust
  MAX_SPEED: 3.34,         // top normal speed, units/s: 200 km/s, about the Parker Solar Probe's record 192 km/s (NASA, 2024-12-24)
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
  COLLIDE_MARGIN: 20,      // how far above the star's surface the ship stops, units (other bodies use the orbital floor)
  FLOOR_SCALE_HEIGHTS: 20, // orbital floor over a world with air, in scale heights (core/science.js)
  AIRLESS_FLOOR_KM: 50,    // orbital floor over a world without air
  SPAWN_MIN: 600,          // a new game starts this far from the home planet...
  SPAWN_RADII: 8,          // ...or this many of its radii, whichever is farther
  AP_STOP_MIN: 150,        // autopilot stops at least this far above a surface
  AP_STOP_FRAC: 1.5,       // ...or this many of the body's radii, whichever is larger (far enough to see all of it)
  AP_CRUISE_DIST: 2500,    // autopilot drops out of cruise this far from its stopping point
  AP_GAIN: 0.8,            // approach: speed toward the target (in its own frame) = gain * distance left
  AP_APPROACH_SPEED: 250,  // ...but never faster than this, units/s
  AP_BACK_SPEED: 30,       // if too close, back off at most this fast
  AP_EASE: 3,              // how quickly the ship's velocity settles onto the autopilot's wanted velocity, per second
  AP_TURN: 1.5,            // autopilot turn rate, radians/s
  ALIGN_DONE: 0.002,       // Align to counts as locked on when the nose is this close to the body, radians
  AP_ALIGN: 0.35,          // only drive when within this angle of the target (radians)
  ORBIT_RINGS: Object.freeze({ low: 1.06, medium: 4.2, high: 6.6 }),   // distance from the body's centre, in body radii (like LEO, GPS, GEO); 'low' applies to the star only, elsewhere it is the floor
  ORBIT_FLOOR: 40,         // no ring is closer to the star's surface than this
  ORBIT_SPEEDUP: 5.87,     // real orbital speed sqrt(GM/r), times this: an Earth-size Low orbit takes 15 minutes, not the real 88 (a game choice)
  ORBIT_SPEED_MAX: 200,    // ...but never faster than this, units/s
  AP_ORBIT_BLEND: 200,     // the sideways motion fades in over this distance as the ship nears its orbit
  AP_ARRIVE: 30,           // within this distance of the stopping point counts as arrived (autopilot then holds station)
  // Warp: the drive for long trips (Alcubierre-style, an approved departure; see docs/vault/Science-Audit.md).
  // It is timed, not speed-capped: a trip of 1 AU takes WARP_SECONDS, longer trips a little more, never over WARP_MAX_SECONDS.
  WARP_SPOOL: 2,           // seconds to charge after lining up
  WARP_SECONDS: 45,
  WARP_TIME_EXP: 0.22,     // time grows with distance to this power
  WARP_MAX_SECONDS: 280,   // the Commander's limit is 5 minutes for any trip, spool and arrival included
  WARP_START: 100,         // how sharply warp starts: a smaller number is a harder launch
  WARP_EXIT: 300,          // drop out of warp this far before the stopping point
  WARP_MIN: 3000,          // Warp to: closer than this, do not warp: just fly there
  AUTO_WARP_MIN: 10000,    // Orbit warps first when farther than this (20 s of cruising; below that warp is no quicker)
  WARP_ALIGN: 0.05,        // charge only when facing the target this closely, radians
});

export const VIEW = Object.freeze({
  LOOK_SENS: 0.005,        // radians per pixel of mouse drag
  RECENTER: 0,             // free-look camera easing back behind the ship (0 = stays where the pilot leaves it)
  CENTER_RATE: 6,          // how fast the C key swings the camera back behind the ship
  SHIP_LENGTH_M: 22,       // the frigate: 20 % of the International Space Station's 109 m
  ZOOM_MIN: 0.6,           // closest and farthest camera distance, as a multiple of the normal one
  ZOOM_MAX: 12,
  ZOOM_SENS: 0.0015,       // zoom per wheel pixel (one notch of a normal mouse is about 16 percent)
  SPEED_FEEL_REF: 100,     // speed, units/s, at which the view has widened by its normal 12 degrees (its own number, so a lower top speed does not stretch the view)
  WARP_FOV: 16,            // extra field of view at full warp, degrees (a mild stretch)
  STREAK_COUNT: 160,
  BELT_ROCKS: 4000,
  SKY_RADIUS: 4e5,         // background stars, drawn first so nothing is ever hidden behind them
  // Painted planet surfaces (render/surface.js; sources in docs/vault/Surface-Textures.md). Colours are chosen by eye.
  SURFACE: Object.freeze({
    seaLevel: 0.098,       // terrain height under which is sea: leaves about 71 % ocean, as on Earth
    cloudLevel: -0.066,    // cloud noise over which there is cloud: about two thirds of the sky, thin in places
    terrainGain: 0.71,     // each finer terrain octave is this much weaker (2^-0.5: the fractal measured on real planets)
    detailGain: 0.82,      // ground mottling and cloud texture keep more of their strength when close (by eye)
    noiseSize: 128,        // side of the block of random numbers the fine layers read (2 MB)
    haze: 0.05,            // blue air seen looking straight down; it thickens toward the edge of the disc
    colors: Object.freeze({
      deep: 0x0a2250, shallow: 0x1d5c7a, forest: 0x23451f, grass: 0x5d7233, desert: 0xb59a68,
      tundra: 0x77705a, rock: 0x6b5c4c, snow: 0xe8eef2, cloud: 0xf4f6f8, air: 0x6f9fe0,
    }),
  }),
  SKY_STARS: 1500,
  DUST_COUNT: 700,
  DUST_CELL: 1200,
  CAMERA_FAR: 2e9,
  MAP_FIT: 0.9,            // the outermost orbit reaches this share of the half screen when the map opens
  MAP_ZOOM_SENS: 0.004,    // map zoom per wheel pixel (one notch of a normal mouse is about 1.5x)
  MAP_MAX_SCALE: 4,        // closest map zoom, pixels per world unit
  MAP_MOON_MIN_PX: 14,     // a moon shows once its orbit is this big on screen
  MAP_GLIDE_SECONDS: 1,    // how long the move to a clicked body takes
  MAP_FOCUS_FIT: 0.8,      // the outermost moon orbit reaches this share of the half screen in a close-up
  MAP_FOCUS_REACH: 1500,   // close-up half width for a body with no moons, world units (about a typical moon orbit)
  MAP_PANEL_PX: 320,       // screen width the console takes, so a close-up is centred beside it
  MAP_PICK_PX: 10,         // how near a click must be to a small dot
  MAP_DOT: Object.freeze({ star: 8, planet: 5, moon: 3.5, asteroid: 3 }),   // smallest dot drawn, pixels: true sizes would be invisible
});
