// All tuning numbers live here. Units are arbitrary "units", seconds, and radians.
// CONFIG is read by the simulation (core/). VIEW is only used by drawing and input code.
export const CONFIG = Object.freeze({
  HOME_SEED: 42283,          // the old home system, kept for the tests and ?seed=42283 (the game opens in START_SYSTEM now): a Sun-like star, an Earth-like home, a belt and giants
  // The galaxy (docs/vault/Generation-Rules.md, "Galaxy"; Commander 2026-12-16): exactly COUNT systems from one fixed master seed (420,
  // the Commander's pick), the same galaxy for every player. A world or star kind that is missing is fixed by drawing another seed for
  // an ordinary slot (never Genesis's, never the only holder of another kind), at most MAX_REDRAWS candidates per kind, then an error.
  GALAXY: Object.freeze({ VERSION: 1, COUNT: 8000, MASTER_SEED: 420, MAX_REDRAWS: 50000, required: null }),   // required: null = every kind in galaxy.js
  // Genesis (Invented, a departure from the science rule, Commander 2026-12-16): the one system in the galaxy with a Sun-like star and
  // three large Utopia worlds in its habitable zone, never claimed at generation. radiusE: Utopia's own range is 1 to 1.5, so "large" is
  // the top of it. edge: where the first and last Utopia sit in the zone (times its inner and outer edge); the worlds end up about 12
  // mutual Hill radii apart (the usual 30 cannot fit three in the zone; never under SPACING_SMALL.min). maxDonors: how many seeds are
  // tried for the ordinary rest of the system. exclude: kinds the rest of Genesis never has.
  GENESIS: Object.freeze({ name: 'Genesis', worlds: 3, radiusE: Object.freeze([1.3, 1.5]), edge: Object.freeze([1.04, 0.96]), maxDonors: 5000,
    exclude: Object.freeze(['utopia', 'superpuff', 'iron', 'strippedcore', 'steam', 'hycean', 'diamond']) }),
  // The wormhole network (Generation-Rules.md, "Wormhole network"; Commander 2026-12-16; Invented, no real-world basis): which of the
  // galaxy's systems each link to. Two-way, connected, 1 to 6 links per system. degreeWeights: odds of a target of 1, 2, ... 6 links (a game
  // choice, mean about 3.1; the final counts are measured, tests/wormholes.test.js). pairAttempts: tries to pair a leftover link slot.
  // Where each wormhole sits in its system (Generation-Rules.md, Wormholes; Decided 2026-12-14, built 2026-12-16): pastAu is how far past the
  // outermost planet or the belt's outer edge, minElevationDeg the least angle above or below the system's plane (up to straight over or
  // under), noPlanetAuPerSun the distance it starts from with no planet. installationKm: the radius of the whole lit installation, which is
  // what the ship keeps out of and stops outside (a game choice); mouthKm: the dark sphere at its centre (a game choice, a throat's size is a
  // free parameter in the theory). The lights are drawn by VIEW.WORMHOLE.
  WORMHOLES: Object.freeze({ VERSION: 1, minLinks: 1, maxLinks: 6, degreeWeights: Object.freeze([8, 27, 30, 20, 10, 5]), pairAttempts: 50,
    pastAu: Object.freeze([0.25, 1.0]), minElevationDeg: 45, noPlanetAuPerSun: 1, installationKm: 20000, mouthKm: 4000, color: 0x9fd8ff }),
  // The jump through a wormhole (Generation-Rules.md, Jump; Commander 2026-12-16): the transition lasts at least minSeconds (ship seconds) and until
  // the next system is loaded. The ship arrives at rest arriveRadii installation radii from the partner wormhole, on the star's side (game choices).
  JUMP: Object.freeze({ minSeconds: 5, arriveRadii: 3 }),
  START_SYSTEM: 315,          // the galaxy system the game opens in and Home returns to (a placeholder until the creation sequence exists; Commander 2026-12-16)
  STEP: 1 / 60,            // fixed simulation step, seconds
  MAX_STEPS_PER_FRAME: 5,  // catch-up limit after a slow frame
  R: 3000000000,           // edge of the playable space (1200 AU): far beyond the outermost planet, and the blue giant's gas giant out to 560 AU (stage 8; was 4e8, 160 AU)
  UNITS_PER_AU: 2500000,   // scale B (Commander, 2026-12-12): true proportions; one unit is about 60 km
  // Where the first planet sits, AU round a Sun-like star (scaled by the square root of brightness). A game choice,
  // approved: far enough out that the habitable zone is often filled, close enough that lava worlds still form.
  FIRST_PLANET_AU: Object.freeze([0.1, 0.5]),
  HOT_JUPITER_AU: Object.freeze([0.03, 0.09]),   // a migrated giant round a Sun-like star: orbits of about 10 days or less
  OUTER_LIMIT_AU: 35,      // no planet farther out than this times the star's mass in Suns
  // Planet spacing, in mutual Hill radii (docs/vault/Generation-Rules.md): the typical gap, the least allowed, and how
  // widely gaps scatter. Small pairs: 30 is an approved departure from the observed 20 (Weiss et al. 2018).
  SPACING_SMALL: Object.freeze({ typical: 30, min: 10, spread: 0.4 }),
  SPACING_GIANT: Object.freeze({ typical: 12, min: 7, spread: 0.3 }),   // any pair with a gas or ice giant
  SPACING_MAX_HILL: 1.4,   // no gap times the mutual Hill size passes this, so heavy giants are at most 5.7 x farther out
  // A gas giant's radius follows its mass (Earths): up to bendMassE it grows as mass^below, past it as mass^above
  // (Chen & Kipping 2017, https://arxiv.org/abs/1603.08614), pinned to Jupiter. Heat from a near star, which puffs
  // giants up, is left out. massE: lightest and heaviest, spread evenly by ratio (a game choice). spread: radius varies this much either way
  // (a game choice; the paper's scatter is about 15 % below the bend and 7 % above it).
  GIANT_SIZE: Object.freeze({ massE: Object.freeze([60, 900]), jupiterMassE: 317.8, jupiterRadiusE: 10.97, bendMassE: 132, below: 0.59, above: -0.04, spread: 0.05 }),
  // Sub-Neptunes (docs/vault/Generation-Rules.md, Sub-Neptunes). radiusE: size limits in Earth radii; Fulton et al. 2017
  // (https://arxiv.org/abs/1703.10375) find sub-Neptunes at 1.75 to 3.5 with few planets at 1.5 to 2.0, so the lower limit is
  // 2.0 (a simplification) and the usual size 2.4. Mass follows radius = constant * mass^index (Earths), the Neptunian
  // segment of Chen & Kipping 2017 (https://arxiv.org/abs/1603.08614): index 0.589; the constant 0.81 is Claude's own
  // arithmetic from the paper's table, not a quoted value. Scatter about 15 % is not applied: the mass is the fitted one.
  SUBNEPTUNE: Object.freeze({ radiusE: Object.freeze([2.0, 3.5]), usualRadiusE: 2.4, radiusConstant: 0.81, massIndex: 0.589 }),
  // Super-puffs (Generation-Rules.md, Exotic worlds; decided 2026-12-15, generated since stage 6c). Radius and mass in Earths,
  // chosen uniformly in each range (a game choice). Basis: Masuda 2014 (Kepler-51: masses under 10 Earths, radii 6 to 10) and
  // Libby-Roberts et al. 2020. maxDensityGcc: Lee & Chiang 2016's definition (under 0.3 g/cm3, second hand).
  SUPERPUFF: Object.freeze({ radiusE: Object.freeze([6, 10]), massE: Object.freeze([3, 10]), maxDensityGcc: 0.3 }),
  // Exotic worlds (Generation-Rules.md, Exotic worlds; odds decided 2026-12-15; own stream `exotic/v3`): `share` of systems
  // get one, and `weights` split those (a game choice with no source; the Commander approved it as a starting point). All five kinds are generated
  // (Helium was dropped 2026-12-15); a Hycean rolled round a star other than M or K gives none.
  // Evolved stars (stage 7, Generation-Rules.md; approved 2026-12-15; own stream `starkind/v3`): shares of all systems (7 and 3 in
  // 100, Commander 2026-12-13). Placement, all game choices: a white dwarf's planets sit at least minAu out (engulfed inside, Vanderburg
  // et al. 2020), kinds by `inner` weights, ice or the gas giant beyond its snow line. A red giant's planets: under closeAu only the
  // `close` kinds (survivors, Commander 2026-12-15), up to hotAu barren, then its habitable zone (STARS.RG) and ice beyond.
  EVOLVED: Object.freeze({
    whiteDwarfShare: 0.07, redGiantShare: 0.03, neutronStarShare: 0.01, blueGiantShare: 0.01,   // stage 8: 1 in 100 each (Commander)
    neutronStar: Object.freeze({ firstAu: Object.freeze([0.15, 0.25]), kinds: Object.freeze({ barren: 2, iron: 1, diamond: 2 }) }),
    blueGiant: Object.freeze({ giantShare: 0.2, farAu: 560 }),   // a single gas giant from the snow line out to b Centauri b's 560 AU
    whiteDwarf: Object.freeze({ minAu: 1, inner: Object.freeze({ barren: 3, ice: 2, iron: 1, strippedcore: 1 }) }),
    redGiant: Object.freeze({ closeAu: 1, barrenAu: 2, close: Object.freeze({ lava: 1, strippedcore: 1 }), surfaceFactor: 3 }),
  }),
  // Diamond worlds (stage 8, Generation-Rules.md; round neutron stars only): radius in Earths, uniform (a game choice); mass = radius^3.7 as for rock.
  DIAMOND: Object.freeze({ radiusE: Object.freeze([0.4, 1.6]) }),
  // Pairs and triples (Generation-Rules.md "Pairs and triples"; own stream `multi/v3`). pairShare and tripleShare: of all systems
  // (Commander, 2026-12-13). circumbinaryShare: 6 of the 25 pairs have planets round both stars. Separation: log-normal period curve of
  // Raghavan et al. 2010 (mean and standard deviation of log10 of the period in days), cut to a band in AU (the bands are game choices).
  // sLimit and pFloor: planets keep inside 0.8 and outside 1.2 times the stable limits of Holman & Wiegert 1999 (game margins).
  // A third star orbits at least thirdFactor times the pair's separation out, between thirdMinAu and thirdMaxAu.
  MULTI: Object.freeze({
    pairShare: 0.25, tripleShare: 0.02, circumbinaryShare: 0.24,
    logPeriodDays: Object.freeze({ mean: 5.03, sd: 2.28 }),
    sBandAu: Object.freeze([50, 200]), pBandAu: Object.freeze([0.05, 0.5]),
    thirdFactor: 5, thirdMinAu: 100, thirdMaxAu: 1100,
    sLimit: 0.8, pFloor: 1.2, tilt: 0.1, thirdTilt: 0.5,   // tilt: the companion's orbit lies within this many radians of the planets' plane
  }),
  EXOTIC: Object.freeze({ share: 0.06, weights: Object.freeze({ iron: 1.5, strippedcore: 1.5, superpuff: 1.0, steam: 0.6, hycean: 0.6 }) }),
  // Stripped cores (Generation-Rules.md, Exotic worlds; decided 2026-12-15, built 2026-12-15): the bare core of a giant that
  // lost its gas. massE: 10 to 40 Earths (the lower limit is the mass above which runaway gas accretion is expected, 10 to 20;
  // the upper is TOI-849 b's 40.8: Armstrong et al. 2020, https://arxiv.org/abs/2003.10314), drawn log-uniform (a game choice).
  // densityGcc 5.5 is TOI-849 b's measured density, so radius = (mass x 5.51 / 5.5)^(1/3) in Earths. au: its orbit, in AU for a
  // Sun-like star (times the cube root of the star's mass, as for the hot Jupiter); TOI-849 b is at about 0.0155 AU
  // (Claude's arithmetic from its 0.7655 day period), the range is a game choice.
  STRIPPED: Object.freeze({ massE: Object.freeze([10, 40]), densityGcc: 5.5, au: Object.freeze([0.012, 0.03]) }),
  // Steam worlds (Generation-Rules.md, Exotic worlds; decided 2026-12-15, built 2026-12-15): a hot water-rich planet under a
  // steam air, modelled on GJ 9827 d (Piaulet-Ghorayeb et al. 2024, arXiv:2410.03527: 3.02 Earth masses, 1.98 radii, Teq about
  // 620 K, 0.053 AU, water above 31 % of the air by volume) and K2-38b (8.63 Earth masses, 2.61 radii, as quoted in Mousis et
  // al. 2020, arXiv:2002.05243). massE: 2 to 9 Earths, drawn log-uniform, and densityGcc: 2.0 to 2.8 g/cm3 (GJ 9827 d is about
  // 2.1 and K2-38b 2.7: Claude's arithmetic from their mass and radius) are game choices. teqK: 450 to 700 K and the orbit it
  // gives, au = (teqConstK / Teq)^2 x sqrt(star luminosity): teqConstK 255 K is Claude's formula for an Earth-like albedo of 0.3
  // (it puts GJ 9827 d at 0.053 AU); the range is a game choice (Aguichine et al. 2021, arXiv:2105.01102, modelled steam worlds
  // only above 400 K; Mousis et al. show the water layer can form even at 300 K).
  STEAM: Object.freeze({ massE: Object.freeze([2, 9]), densityGcc: Object.freeze([2.0, 2.8]), teqK: Object.freeze([450, 700]), teqConstK: 255 }),
  // Hycean worlds (Generation-Rules.md, Exotic worlds; decided 2026-12-15 with the Commander's yes, only round M and K stars):
  // a deep ocean under a hydrogen-rich air, a disputed class (Madhusudhan, Piette & Constantinou 2021, arXiv:2108.10888; the
  // K2-18b reading is challenged by Wogan et al. 2024, arXiv:2401.11082, and Shorttle et al. 2024, arXiv:2401.05864).
  // massE: 2 to 10 Earths, log-uniform (game choice). Radius uniform between two lines in log10(mass), through the paper's end
  // values: lower 1.1 to 2.0 Earth radii and upper 1.5 to 2.6 at 1 and 10 Earths (lower = 1.1 + 0.9 x log10 m, upper =
  // 1.5 + 1.1 x log10 m; Claude's straight-line reading of the paper's region). teqK: 250 to 430 K, albedo 0.5 and full heat
  // sharing, au = (teqConstK / Teq)^2 x sqrt(star luminosity); teqConstK 234.3 K = 278.6 K x 0.5^0.25 (Claude's formula; it
  // gives K2-18 b at 0.153 AU and TOI-270 d at 0.072 AU, as in the paper's Table 1). stars: only M and K (Commander).
  HYCEAN: Object.freeze({ massE: Object.freeze([2, 10]), radiusLow: Object.freeze([1.1, 0.9]), radiusHigh: Object.freeze([1.5, 1.1]),
    teqK: Object.freeze([250, 430]), teqConstK: 234.3, stars: Object.freeze(['M', 'K']) }),
  // Iron worlds (Generation-Rules.md, Exotic worlds; decided 2026-12-15, radius rule revised 2026-12-15; not generated yet).
  // massE: 1 to 8 Earths and cmf: core mass fraction 0.6 to 0.8 are game choices. Radius (Earths): up to cmfFitMax the fit of
  // Zeng, Sasselov & Jacobsen 2016 (https://arxiv.org/abs/1512.08827, Eq. 2, valid for CMF 0 to 0.4 and 1 to 8 Earths):
  // (fitBase - fitSlope x CMF) x mass^(1/fitIndex). Above 0.4 the paper gives no fit, so the radius is blended in a straight
  // line between the fit at 0.4 and the paper's "100%fe" column (Table 2: radius at 1, 2, 4 and 8 Earths), joined straight
  // between those masses on a log scale. Simplified: the blend is Claude's, not the paper's.
  IRON: Object.freeze({ after: 0, massE: Object.freeze([1, 8]), cmf: Object.freeze([0.6, 0.8]), fitBase: 1.07, fitSlope: 0.21, fitIndex: 3.7,
    cmfFitMax: 0.4, pureIronRadiusE: Object.freeze([Object.freeze([1, 0.823]), Object.freeze([2, 0.99]), Object.freeze([4, 1.176]), Object.freeze([8, 1.38])]) }),
  // Neighbouring small planets: the outer one's radius over the inner one's. These two follow Weiss et al.'s median 1.14
  // and outer one larger 65 % of the time; each type's size limits bring the measured share down to about 54 %.
  SIZE_STEP: Object.freeze({ typical: 1.14, spread: 0.34 }),
  // Moons of unlocked solid and ocean worlds (docs/vault/Generation-Rules.md, Moons). A large moon on 1 in 6 (Elser et al.
  // 2011 estimate 1 in 12; doubled, approved) of planets over half Earth's mass, large meaning over half our Moon's mass.
  // A collision cannot leave a large moon round a planet past largeMaxRadiusE: rocky 1.6, icy 1.3, ocean counted as icy
  // (Nakajima et al. 2022, https://arxiv.org/abs/2312.15050).
  // Of the rest, smallShare have one or two tiny ones, smallTwoShare of those two. Sizes in Earth radii, orbits in planet
  // radii. Game choices: both size ranges (large: about our Moon's 0.27; small: big enough to see), both orbit ranges (our
  // Moon is at 60; Mars's moons, at 3 and 7, would sit among the orbit rings), the spacing, and the tiny-moon shares.
  SOLID_MOONS: Object.freeze({
    largeShare: 1 / 6, largeMinPlanetMassE: 0.5, largeMaxRadiusE: Object.freeze({ rocky: 1.6, icy: 1.3 }), largeRadiusE: Object.freeze([0.24, 0.27]), largeOrbit: Object.freeze([25, 60]),
    smallShare: 0.2, smallTwoShare: 0.5, smallRadiusE: Object.freeze([0.02, 0.06]), smallOrbit: Object.freeze([10, 20]), smallStep: Object.freeze([1.5, 1.9]),
  }),
  // A giant's moons together weigh this share of it: 1.1 to 2.5 in 10,000 for Jupiter, Saturn and Uranus (Canup & Ward
  // 2006, https://doi.org/10.1038/nature04860); the lower end rounded to 1.
  GIANT_MOONS_MASS: Object.freeze([1e-4, 2.5e-4]),
  // Every gas or ice giant past the snow line has rings, as all four in the Solar System do; this share has bright ice rings
  // like Saturn's, the rest faint dark ones (a game choice from a sample of four).
  RING_BRIGHT_SHARE: 0.25,
  BELT_CLEAR: 1.25,        // the middle of the asteroid belt is at least this far past the planet inside it
  // Orbit tilts, degrees: [usual, upper end]. Ranges approved by the Commander; sources in docs/vault/Orbit-Tilts.md
  TILT_CROWDED: Object.freeze([1.5, 5]),    // ordinary planets
  TILT_LOOSE: Object.freeze([8, 25]),       // systems with few planets, and gas giants beyond the snow line
  TILT_FEW_PLANETS: 3,                      // "few": this many or fewer
  TILT_DISTURBED: Object.freeze([20, 60]),  // lowest and highest in a disturbed system
  TILT_DISTURBED_SHARE: 0.02,               // share of systems that are disturbed (a game choice: no reliable rate)
  SPIN_LOCK_AU: 0.45,      // planets closer than this (times the cube root of the star's mass) keep one face to the star
  ROCKY_DAY_HOURS: Object.freeze([10, 40]),   // day lengths of unlocked rocky worlds (Earth 23.9, Mars 24.6)
  GIANT_DAY_HOURS: Object.freeze([10, 17]),   // and of giants (Jupiter 9.9 to Uranus 17.2)
  GIANT_TILT_MAX: 30,      // degrees (Jupiter 3, Saturn 27, Neptune 28)
  FLATTEN_PER_Q: 0.74,     // giants: flattening is about this times spin-to-gravity at mean radius (Jupiter 0.78, Saturn 0.70, Uranus 0.79, Neptune 0.67)
  FLATTEN_MAX: 0.1,        // no giant is squashed more than this (about Saturn's 0.098, the most in the Solar System)
  // Ice moons of giants closer than this many planet radii are tidally heated and cracked like Europa (9.6 Jupiter radii);
  // farther ones are old and cratered. Ganymede, at 15, is mostly past it. Exact line is a game choice.
  ICE_CRACK_RADII: 13,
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
  PULSAR_ORBIT_KM: 100000, // every ring round a pulsar is this far above it, and the ship circles at MAX_SPEED (Commander, 2026-12-16; Science-Audit.md G4): the ordinary floor would give about 51,000 km/s
  PULSAR_STOP_KM: 20000,   // Fly to a pulsar stops this far above it (Commander, 2026-12-16)
  ORBIT_SPEEDUP: 5.87,     // real orbital speed sqrt(GM/r), times this: an Earth-size Low orbit takes 15 minutes, not the real 88 (a game choice)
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
  // A wormhole's lights (Generation-Rules.md, Wormholes; Invented, the Commander asked for "large, stationary, blinking lights, as if the area
  // had been set up for it on purpose"; every number is an artist's choice): a ring of `lights` beacons at ringFrac of the installation's
  // radius, facing the star, one bright light chasing round the ring every cycleSeconds, the rest at `idle`. lightKm: a light's real size;
  // minScreen: its least size as a share of the screen's height, so it can be seen from millions of kilometres.
  WORMHOLE: Object.freeze({ lights: 8, ringFrac: 0.85, lightKm: 1500, minScreen: 0.03, cycleSeconds: 2.4, idle: 0.22, color: 0xffe9a8, mouthColor: 0x04040a }),
  // Bright rings copy Saturn's (NASA, https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html): the C, B, Cassini
  // Division and A rings, as [inner, outer] in planet radii, color, opacity. Opacity is 1 - e^-depth for a mid-range optical
  // depth; a brighter color stands for a higher albedo. The exact colors are an artist's choice. Faint rings are not drawn:
  // true to life they cannot be seen.
  RING_SHADOW: 0.12,      // how much of its color a ring keeps inside the planet's shadow
  RING_SEGMENTS: 256,     // pieces round each band
  RING_BANDS: Object.freeze([
    Object.freeze([1.239, 1.526, 0x8f8272, 0.18]),
    Object.freeze([1.526, 1.950, 0xe3d6bd, 0.77]),
    Object.freeze([1.950, 2.030, 0xa89d8b, 0.05]),
    Object.freeze([2.030, 2.270, 0xd3c7b0, 0.5]),
  ]),
  // The jump transition overlay (ui/jumpfx.js; an artist's choice): streaks of stars in a tunnel, a white flash at each end.
  JUMP: Object.freeze({ streaks: 140, flashSeconds: 0.6, rampSeconds: 1.5 }),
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
    terrainGain: 0.71,     // each finer terrain octave is this much weaker (2^-0.5: the fractal measured on real planets)
    detailGain: 0.82,      // ground mottling and cloud texture keep more of their strength when close (by eye)
    noiseSize: 128,        // side of the block of random numbers the fine layers read (2 MB)
    // One entry per planet type: which recipe, its numbers and its colours. Utopia is invented (look approved 2026-12-13).
    // shelf: how far under sea level the shallow colour reaches. streaks: plankton colour in open water. veil: how solid
    // cloud is. isles: how much the arc lines lift the sea floor into island chains. snowLift: raises the snow line.
    defaults: Object.freeze({ shelf: 0.07, streaks: 0.55, veil: 1, isles: 0, snowLift: 0 }),
    kinds: Object.freeze({
      // sea: terrain height under which is sea (0.098 leaves about 71 % ocean, as on Earth). cloud: cloud noise over
      // which there is cloud (-0.066: about two thirds of the sky, thin in places). dry: strength of the dry belt.
      temperate: { paint: 'earthlike', numbers: { sea: 0.098, cloud: -0.066, dry: 1, haze: 0.05 }, colors: {
        deep: 0x0a2250, shallow: 0x1d5c7a, forest: 0x23451f, grass: 0x5d7233, desert: 0xb59a68,
        tundra: 0x77705a, rock: 0x6b5c4c, snow: 0xe8eef2, cloud: 0xf4f6f8, air: 0x6f9fe0 } },
      jungle: { paint: 'earthlike', numbers: { sea: 0.05, cloud: -0.11, dry: 0.15, haze: 0.06 }, colors: {
        deep: 0x08283f, shallow: 0x1c6660, forest: 0x0f3d16, grass: 0x2f6b22, desert: 0x8a8a4a,
        tundra: 0x5c6e4a, rock: 0x5a5040, snow: 0xe8eef2, cloud: 0xf4f6f8, air: 0x74b0d0 } },
      ocean: { paint: 'earthlike', numbers: { sea: 0.3, cloud: -0.1, dry: 0.5, haze: 0.06 }, colors: {
        deep: 0x061c4a, shallow: 0x14507e, forest: 0x2a4a24, grass: 0x66763a, desert: 0xbfa878,
        tundra: 0x77705a, rock: 0x5c5248, snow: 0xe8eef2, cloud: 0xf4f6f8, air: 0x6f9fe0 } },
      // plains: height of the noise above which lie dark lava plains. craters: share of places that hold a crater.
      // An iron world: the barren rock paint, darker and bluer-grey as bare metal would look (an artist's choice; no source).
      iron: { paint: 'barren', numbers: { plains: 0.05, craters: 0.6 }, colors: { high: 0x77747a, plain: 0x3a393d } },
      // A stripped core: bare rock, a little warmer-brown than barren rock (an artist's choice; no source).
      // A diamond world: the barren rock paint in pale, glassy violet-white (an artist's choice; no source).
      diamond: { paint: 'barren', numbers: { plains: 0.1, craters: 0.35 }, colors: { high: 0xe6e0f0, plain: 0x9a90b0 } },
      strippedcore: { paint: 'barren', numbers: { plains: 0.12, craters: 0.5 }, colors: { high: 0x8d7d70, plain: 0x4a403a } },
      barren: { paint: 'barren', numbers: { plains: 0.08, craters: 0.8 }, colors: { high: 0x9a928a, plain: 0x4b4846 } },
      asteroid: { paint: 'barren', numbers: { plains: 0.3, craters: 0.9 }, colors: { high: 0x6e6a66, plain: 0x44413e } },
      ice: { paint: 'ice', numbers: { craters: 0.15 }, colors: { ice: 0xdde8ee, stain: 0xb9a892, crack: 0x7a4632 },
        // old ice: the cratered recipe, no dark plains, dirty ice with bright fresh craters (Callisto)
        old: { paint: 'barren', numbers: { plains: 1, craters: 0.95 }, colors: { high: 0x7d756b, plain: 0x7d756b } } },
      lava: { paint: 'lava', numbers: { sulfur: 0.5, glow: 1.4 }, colors: {
        crust: 0x1c1512, old: 0x4a3a30, sulfur: 0xb08a2a, magma: 0xff4a0a, white: 0xffc050 } },
      // cap: how near the pole (sine of latitude) the polar ice starts
      desert: { paint: 'desert', numbers: { craters: 0.3, cap: 0.94, haze: 0.04 }, colors: {
        sand: 0xc4874f, rust: 0x9c4f2a, dark: 0x54382a, cap: 0xece6de, air: 0xd9a47a } },
      utopia: { paint: 'earthlike', numbers: { sea: 0.11, cloud: 0.02, dry: 0, haze: 0.04, shelf: 0.08, streaks: 0.1, veil: 0.7, isles: 0.16, snowLift: 0.6 }, colors: {
        deep: 0x073063, shallow: 0x1fc4b4, forest: 0x175c1c, grass: 0x4c9a2a, desert: 0xc9bd84,
        tundra: 0x6f8a55, rock: 0x6e6a52, snow: 0xf0f5f8, cloud: 0xf8fafc, air: 0x74b8e8 } },
      toxic: { paint: 'toxic', numbers: { haze: 0.09 }, colors: {
        bright: 0xe6d490, shade: 0xb0934e, stain: 0x9a7440, air: 0xe8d8a0 } },
      gas: { paint: 'gas', numbers: { haze: 0.02 }, colors: {
        zone: 0xe3d3b8, belt: 0x9c7152, accent: 0xc98f5e, pole: 0x6d6660, storm: 0xb05a3c, air: 0xd8c8b0 } },
      // A world with thick air and no source for its make-up: the ice giant paint, paler and hazier (an artist's choice).
      subneptune: { paint: 'icegiant', numbers: { haze: 0.1 }, colors: {
        base: 0xa7c8d4, deep: 0x6d9bb0, pole: 0x8fb4c4, streak: 0xf0f6f8, air: 0xb8d8e6 } },
      // A steam world: the ice giant paint in milky white-grey with heavy haze (an artist's choice, no source; the paper
      // expects no water clouds, so its true look is unknown).
      steam: { paint: 'icegiant', numbers: { haze: 0.22 }, colors: {
        base: 0xd2d8da, deep: 0xa9b3b8, pole: 0xc2cacd, streak: 0xf4f6f6, air: 0xe0e6e8 } },
      // A Hycean world: the ice giant paint in blue-green with light haze (an artist's choice, no source).
      hycean: { paint: 'icegiant', numbers: { haze: 0.1 }, colors: {
        base: 0x8fc8c4, deep: 0x4f9aa0, pole: 0x7ab8b8, streak: 0xe0f2f0, air: 0xa8dcd6 } },
      // A super-puff: the ice giant paint, even paler and hazier, since the Kepler-51 planets show flat, hazy spectra
      // (an artist's choice; no haze physics).
      superpuff: { paint: 'icegiant', numbers: { haze: 0.16 }, colors: {
        base: 0xb4cfd6, deep: 0x8fb2c0, pole: 0xa4c2cc, streak: 0xf2f7f8, air: 0xc4dce6 } },
      icegiant: { paint: 'icegiant', numbers: { haze: 0.07 }, colors: {
        base: 0x8fd0d8, deep: 0x4f97b8, pole: 0x6fb0c0, streak: 0xeaf6f8, air: 0xa0d8e8 } },
    }),
  }),
  SKY_STARS: 1500,
  // The nebula sky (render/nebula.js). Brighter than real nebulae, a departure the Commander approved; see docs/vault/Sky.md
  NEBULA: Object.freeze({
    strength: 0.44,      // how bright: 80 % of the subtle sample the Commander picked
    cover: 0,            // more than 0 puts cloud over more of the sky
    size: 1024,          // pixels along each face of the sky box
    picked: Object.freeze({ 42283: 7.3 }),   // the home system shows the very sky that was approved
    // Glowing hydrogen (red) and its hottest parts, doubly ionised oxygen (teal), dust reflecting blue starlight.
    // Factions will later bring their own sets.
    colors: Object.freeze({ hydrogen: 0x8c1221, hot: 0xf26b4d, oxygen: 0x0d8c8c, reflection: 0x1f4dd9 }),
  }),
  DUST_COUNT: 700,
  DUST_CELL: 1200,
  CAMERA_FAR: 5e9,
  MAP_EMPTY_REACH: 5000000,   // the map's half-width, units, in a system with no planet (about 2 AU)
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
