# SnakeSim controls contract

These are DECIDED by the Commander. Do not change, remove or "simplify" any of them without his explicit yes.
`tests/controls.test.js` enforces them against the real input code and the real simulation. If a change makes one of those tests fail, the change is wrong, not the test.

| Input | Behaviour |
|---|---|
| W / S | Thrust forward / reverse |
| A / D while thrusting (W or Space/cruise held) and the right mouse NOT held | The ship TURNS gently left / right (heading changes). It does not strafe. |
| A / D when not thrusting, or with the right mouse held | The ship STRAFES sideways. Heading does not change. |
| Right-drag (moved 5 px or more) | Steers the ship (changes heading) |
| Right click (moved under 5 px) | On a planet or the star, opens the menu at the cursor: Warp to (lines up, charges, warps, then holds station; while lining up or charging, any manual flying input or X cancels it; once travelling it is a direct shot, see the Warp row), Fly to (cruise speed all the way, never warps), Orbit Low, Medium or High (Orbit warps first when the target is far; a pulsar has one Orbit entry only, 100,000 km up, which is also what O does there, and Fly to stops 20,000 km from it; Commander, 2026-12-16), Align to (turns the ship to face that body and keeps facing it as it moves; the ship keeps the speed it already has, travelling where the nose points, and a ship at rest stays at rest; any manual flying input or X breaks it off; it replaces any other autopilot order), Details (a window about that body; changes neither target nor autopilot; Esc or its button closes it), Cancel autopilot (only while one is active). Opening it does not cancel the autopilot. Esc (which then does nothing else) or a press elsewhere closes it. |
| Left-drag | Looks around: moves the camera only, never the heading or direction of travel. The view stays where you leave it, relative to the ship; it does not swing back behind |
| C | Swings the camera back behind the ship. Moves the camera only: the ship and the autopilot are not affected. |
| Mouse wheel | Zooms the camera: forward closer, back farther. Moves the camera only. |
| L (or the System list button) | Shows or hides the list of every body with its range. Click a row to select it, right-click a row for the same menu as on screen. Click a column header to sort by it, again to reverse, a third time for the system's own order (the star stays on top, moons stay under their planet). Esc closes it. |
| M (or the Map button) | Opens or leaves the system map: the system from above at true scale, drawn over a faint view of the flight. The flight view carries on behind it. The System list is put away and comes back as it was. Any open menu or Details window closes. |
| Esc on the map | Leaves the map and nothing more: the selected body stays selected |
| Map: click a body (either button) | Selects it and shows its console: Details, range and the right-click orders (none during a warp). The map stays open after an order. The view glides (about 1 s) to a close-up of that planet and all its moons, and stays with it as it moves until the map is dragged. A moon: its planet's system. The star: the whole system. Wheel or drag stops a glide. T selects without moving the map. |
| Map: wheel, left-drag, C | Zooms toward the pointer, slides the map, glides back to the whole system. The flight camera is not touched. Moons appear once zoomed in. |
| Map: other keys | G, O, T, X and Home work as in flight. L does nothing. Flying keys (W S A D, arrows, R F, Shift, Space) and mouse steering do nothing: the ship carries on by itself. |
| Left click (moved under 5 px) | Selects the planet or star under the cursor |
| Arrows, R / F | Turn and pitch |
| Shift | Boost |
| Space (hold) | Cruise |
| X | Stop: at rest relative to the body the ship is moving with (see the Speed row), else relative to the star |
| Home | Start over: back in Low orbit of the home planet, as at game start |
| Home button (top, beside System list) | From another system (`?seed=`), goes to the home system (a fixed galaxy system, `CONFIG.START_SYSTEM`; a placeholder until the creation sequence exists, Commander 2026-12-16), in Low orbit of its home planet, and takes `?seed=` out of the address. Already in the home system, the same as the Home key. The Home key stays in the system being viewed. |
| Game start | The ship is already in Low orbit of the home planet, on its sunlit side. Flying input takes over, as from any autopilot order. |
| T | Cycle target. Esc clears it. (Keyboard shortcut for selecting a body; clicking it does the same.) |
| G | SHORTCUT for the right-click menu item "Fly to". Fly to the target on autopilot: turns to face it, cruises at full cruise speed however far it is (it never warps; that is what Warp to is for), slows smoothly, stops above the surface, then holds station beside it, matching its motion. Any manual flying input, X, a new order, or Home cancels it. Selecting another body does not (see the Destination row). Boost and looking around do not. |
| O | SHORTCUT for the right-click menu item "Orbit: Medium". Fly to the target and orbit it (a circle around its centre at a set range, in its own frame; the orbit is as steep as the angle you arrive from, so coming in from overhead goes over the poles). Warps first if it is far (over 10,000 units), unlike G. Same cancel rules as G. G or O again switches mode. |
| Warp (any order that warps) | A direct shot. Once travelling, nothing drops the ship out: flying input, X, new orders, Cancel autopilot and choosing another target all leave the flight alone (selecting and Details still work; the menu offers only Details). Dropping out early is a technology to be researched later. Home still starts over. |
| Destination (any autopilot order) | The body being flown to, circled or faced stays the destination until the order ends or a new one is given. Clicking, T, Esc or the list can select other bodies without cancelling it. Its row in the system list has a green fill. |
| Wormhole (Commander, 2026-12-14; built 2026-12-16) | Each wormhole is a fixed, targetable place listed in the System list as "Wormhole to S-nnnn" (the linked system), also reachable with T and a click. Right-click offers Warp to, Fly to, Jump to and Details (and Cancel autopilot while flying), no Orbit and no Align: it is flown to and stops outside its lights. It is drawn as a dark sphere ringed by blinking lights. |
| Orbital floor | The closest the ship can get to a planet, moon or asteroid, by autopilot or by hand. Orbit Low sits on it. It depends on the air and gravity (50 km where there is no air). Details shows it. The star has none yet: the ship stops 20 units above it. |
| Normal top speed 200 km/s, cruise about 30,000 km/s; speed is shown in km/s. Inside a planet's or moon's sphere of influence the ship moves with that body: speed, W, cruise, X and the start are measured against it, and it is named. Outside, against the star. Only that one speed is shown | Warp is timed, not speed-capped: about 45 s for 1 AU, never over 5 minutes. Research is to make it faster. |

## Decided, not built yet
Not in the game and not covered by the tests.

| Input | Behaviour |
|---|---|
| Jump to (Commander, 2026-12-14; built 2026-12-16) | Wormholes, and only wormholes, get a "Jump to (system)" option in the System list (the list text names the linked system, for example "(Jump to S-1000)"). "Jump to" warps to the wormhole, then a transition (at least 5 s, longer if the next system is still loading) ends with the ship in that system, free to fly. Right-click on a wormhole (screen, System list or the map console) offers it, labelled "Jump to S-0942". Taking the controls or the Home key before the ship arrives cancels it; once warp has begun it cannot be aborted. During the transition the controls are dead and the Home key and button are ignored. The ship arrives at rest 3 installation radii from the partner wormhole, on the star's side, facing the star. |

## Game guide notes
This file is the source for the player-facing controls section of the game guide. Keys marked SHORTCUT stay forever as keyboard equivalents of a menu action, and the guide should list each key next to its menu item. The right-click menu (see `docs/vault/Orbit-Menu-Spec.md`) will be the main way to give orders; right-click without moving opens it, right-drag still steers.
