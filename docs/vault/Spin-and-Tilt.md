# Spin and tilt

Built 2026-12-13 (`space/core/spin.js`, numbers in `CONFIG`). Each body turns at its true rate in real time. A separate seeded stream (`spin <body id>`), so the generator is unchanged. Details shows day length and axial tilt.

| Rule | Basis |
| --- | --- |
| Rocky planets and the asteroid: tilt equally likely in any direction | Kokubo & Ida 2007, ApJ 671, 2082 (giant impacts give isotropic obliquity; read from later summaries) |
| Moons keep one face to their planet | The large moons of the Solar System |
| A giant's moons circle over its equator, leaning with it | The large regular moons of Jupiter, Saturn and Uranus (general knowledge); rocky planets' impact moons are left near the flat |
| Planets within 0.45 AU x cube root of the star's mass keep one face to the star | Kasting, Whitmire & Reynolds 1993, Icarus 101, 108: a risk for stars under about two thirds of a solar mass. The single distance is our approximation |
| Day length: rocky 10 to 40 h, giants 10 to 17 h | Solar System values (NASA planetary fact sheets); uniform choice is a game choice |
| Giant tilt up to 30 degrees | Solar System giants except Uranus; a game choice |
| Gas and ice giants are flattened by 0.74 x (spin^2 x radius^3 / (G x mass)), at the same volume, never more than 0.1 (a limit some fast, light giants reach) | The factor is fitted to Jupiter, Saturn, Uranus and Neptune (NASA planetary fact sheets) |

`body.radius` is the equator radius, so orbits, floors and collisions use a ball that wide: over the poles the ship is higher above the cloud tops than the number says, by the difference between the two radii (about 2,000 km on the home system's largest giant, up to a tenth of the radius at the 0.1 limit). Rocky bodies are spheres.

Simplified: no resonances such as Mercury's, no precession, locked bodies have no tilt. The ship does not turn with the ground. 
