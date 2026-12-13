// The Milky Way in the sky: the model must look like the real one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { milkyWay, galacticOf } from '../core/galaxy.js';
import { VIEW } from '../core/config.js';

const RAD = Math.PI / 180;
const light = milkyWay(1, VIEW.GALAXY);
const mean = (b, from, to) => { let s = 0, n = 0; for (let l = from; l <= to; l += 2) { s += light(l * RAD, b * RAD); n++; } return s / n; };

test('a band, brightest toward the galactic centre, split by dust', () => {
  assert.ok(mean(0, -180, 178) > 4 * mean(60, -180, 178), 'band against high latitude');
  assert.ok(mean(-5, -20, 20) > 2 * mean(-5, 160, 200), 'centre against anticentre');
  assert.ok(mean(0, -20, 20) < mean(-5, -20, 20), 'a dark lane along the middle toward the centre');
});

test('the band is tipped about 60 degrees to the plane of the planets', () => {
  const pole = galacticOf(0, -1, 0);   // the system's north
  assert.ok(Math.abs(90 - pole.b / RAD - 60.2) < 0.5);
  const centre = galacticOf(Math.cos(5.54 * RAD) * Math.cos(266.84 * RAD), Math.sin(5.54 * RAD), Math.cos(5.54 * RAD) * Math.sin(266.84 * RAD));
  assert.ok(Math.abs(centre.l) < 0.01 && Math.abs(centre.b) < 0.01);
  // Longitude 90 is in Cygnus: right ascension 318, declination +48, which is ecliptic longitude 346, latitude +60
  const cygnus = galacticOf(Math.cos(59.6 * RAD) * Math.cos(346 * RAD), -Math.sin(59.6 * RAD), Math.cos(59.6 * RAD) * Math.sin(346 * RAD));
  assert.ok(Math.abs(cygnus.l / RAD - 90) < 2 && Math.abs(cygnus.b / RAD) < 2, `${cygnus.l / RAD} ${cygnus.b / RAD}`);
});
