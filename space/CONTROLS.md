# SnakeSim controls contract

These are DECIDED by the Commander. Do not change, remove or "simplify" any of them without his explicit yes.
`tests/controls.test.js` enforces them against the real input code and the real simulation. If a change makes one of those tests fail, the change is wrong, not the test.

| Input | Behaviour |
|---|---|
| W / S | Thrust forward / reverse |
| A / D while thrusting (W or Space/cruise held) and the right mouse NOT held | The ship TURNS gently left / right (heading changes). It does not strafe. |
| A / D when not thrusting, or with the right mouse held | The ship STRAFES sideways. Heading does not change. |
| Right-drag | Steers the ship (changes heading) |
| Left-drag | Looks around: moves the camera only, never the heading or direction of travel |
| Left click (moved under 5 px) | Selects the planet or star under the cursor |
| Arrows, R / F | Turn and pitch |
| Shift | Boost |
| Space (hold) | Cruise |
| X | Stop |
| Home | Reset to the spawn point |
| , and . | Time warp down / up (world only, never the ship) |
| T | Cycle target. Esc clears it |
| G | Fly to the target on autopilot: turns to face it, cruises, slows smoothly, stops above the surface, then holds station beside it, matching its motion. Any manual flying input, X, a new target, or Home cancels it. Boost and looking around do not. |
| O | Fly to the target and orbit it (a circle around it at a set range, in its own frame). Same cancel rules as G. G or O again switches mode. |
| Normal top speed 100, cruise 1000 | |
