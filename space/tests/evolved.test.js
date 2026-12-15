// Evolved stars (stage 7, Generation-Rules.md "Stage 7 proposal", approved by the Commander 2026-12-15): white dwarfs and red giants.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../core/config.js';
import { generateSystem } from '../core/system.js';
import { STARS, zones } from '../core/science.js';
import { BY_STAR } from '../core/planets.js';

const SYSTEMS = Array.from({ length: 5000 }, (_, i) => generateSystem(i + 1, C));
const of = (t) => SYSTEMS.filter((s) => s.star.type === t);

test('white dwarfs are about 7 in 100 systems and red giants 3 in 100', () => {
  assert.ok(Math.abs(of('WD').length / SYSTEMS.length - 0.07) < 0.012, `WD ${of('WD').length}`);
  assert.ok(Math.abs(of('RG').length / SYSTEMS.length - 0.03) < 0.01, `RG ${of('RG').length}`);
});

test('an evolved star is never drawn as an ordinary one, and carries its fixed zones', () => {
  assert.equal(STARS.WD.weight, 0);
  assert.equal(STARS.RG.weight, 0);
  assert.deepEqual(zones(STARS.WD), { hzIn: 0.005, hzOut: 0.02, snow: 5 });   // Agol 2011
  assert.deepEqual(zones(STARS.RG), { hzIn: 2, hzOut: 9, snow: 9 });          // Lopez et al. 2005
});

test('white dwarfs: 1 to 3 planets, none inside 1 AU, only survivor kinds, at most one gas giant, no living worlds', () => {
  const allowed = new Set(['barren', 'ice', 'iron', 'strippedcore', 'gas']);
  const seen = new Set();
  for (const sys of of('WD')) {
    const [lo, hi] = BY_STAR.WD.planets;
    assert.ok(sys.planets.length >= 1 && sys.planets.length <= hi, `seed ${sys.seed}: ${sys.planets.length} planets`);
    assert.ok(sys.planets.filter((p) => p.type === 'gas').length <= 1, `seed ${sys.seed}: gas giants`);
    for (const p of sys.planets) {
      assert.ok(p.au >= C.EVOLVED.whiteDwarf.minAu - 1e-9, `seed ${sys.seed}: planet at ${p.au} AU`);
      assert.ok(allowed.has(p.type), `seed ${sys.seed}: ${p.type}`);
      seen.add(p.type);
    }
  }
  for (const t of allowed) assert.ok(seen.has(t), `no ${t} seen round a white dwarf`);
});

test('red giants: 2 to 4 planets (the odd short one allowed), clear of the star, survivors close in, thawing worlds far out', () => {
  const R = C.EVOLVED.redGiant, seen = new Set();
  let short = 0;
  for (const sys of of('RG')) {
    if (sys.planets.length < BY_STAR.RG.planets[0]) short++;
    assert.ok(sys.planets.length <= BY_STAR.RG.planets[1], `seed ${sys.seed}: ${sys.planets.length} planets`);
    assert.ok(sys.planets.filter((p) => p.type === 'gas').length <= 1, `seed ${sys.seed}: gas giants`);
    for (const p of sys.planets) {
      assert.ok(p.a > sys.star.radius * 3, `seed ${sys.seed}: orbit inside the star`);
      if (p.au < R.closeAu) assert.ok(['lava', 'strippedcore'].includes(p.type), `seed ${sys.seed}: ${p.type} close in`);
      if (p.au >= R.closeAu && p.au < R.barrenAu) assert.equal(p.type, 'barren', `seed ${sys.seed}: ${p.type} at ${p.au}`);
      if (['temperate', 'ocean', 'desert'].includes(p.type)) assert.ok(p.au >= 2 && p.au <= 9, `seed ${sys.seed}: ${p.type} at ${p.au}`);
      seen.add(p.type);
    }
  }
  assert.ok(short <= of('RG').length * 0.1, `${short} red giants short of planets`);
  for (const t of ['lava', 'strippedcore', 'temperate', 'ocean', 'gas']) assert.ok(seen.has(t), `no ${t} seen round a red giant`);
});

test('evolved systems never get a sub-Neptune, a hot Jupiter or another exotic world', () => {
  for (const sys of [...of('WD'), ...of('RG')]) {
    for (const p of sys.planets) {
      assert.ok(!['subneptune', 'superpuff', 'steam', 'hycean'].includes(p.type), `seed ${sys.seed}: ${p.type}`);
    }
  }
});
