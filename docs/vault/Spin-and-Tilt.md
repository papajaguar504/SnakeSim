# Spin and tilt

Built 2026-12-13 (`space/core/spin.js`, numbers in `CONFIG`). Each body turns at its true rate in real time. A separate seeded stream (`spin <body id>`), so the generator is unchanged. Details shows day length and axial tilt.

| Rule | Basis |
| --- | --- |
| Rocky planets and the asteroid: tilt equally likely in any direction | Kokubo & Ida 2007, ApJ 671, 2082 (giant impacts give isotropic obliquity; read from later summaries) |
| Moons keep one face to their planet | The large moons of the Solar System |
| Planets within 0.45 AU x cube root of the star's mass keep one face to the star | Kasting, Whitmire & Reynolds 1993, Icarus 101, 108: a risk for stars under about two thirds of a solar mass. The single distance is our approximation |
| Day length: rocky 10 to 40 h, giants 10 to 17 h | Solar System values (NASA planetary fact sheets); uniform choice is a game choice |
| Giant tilt up to 30 degrees | Solar System giants except Uranus; a game choice |

Simplified: no resonances such as Mercury's, no precession, locked bodies have no tilt. The ship does not turn with the ground. Planets stay spheres (no equatorial bulge).
