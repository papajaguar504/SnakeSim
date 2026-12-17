// The galaxy and Genesis (docs/vault/Generation-Rules.md, "Galaxy"; Commander 2026-12-16): exactly 8,000 systems from one master
// seed, every world and star kind at least once, and exactly one Genesis. Fixed seeds only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../core/config.js';
import { generateGalaxy, systemOf, systemTags, REQUIRED_TAGS } from '../core/galaxy.js';
import { generateGenesis } from '../core/genesis.js';
import { generateSystem } from '../core/system.js';
import { zones, EARTH_PER_SUN } from '../core/science.js';
import { GIANTS } from '../core/spin.js';
import { deriveSeed } from '../core/rng.js';

const GALAXY = generateGalaxy();
const RECORDS = GALAXY.systems.map((_, i) => systemOf(GALAXY, i));
const GENESIS = GALAXY.systems.find((s) => s.genesis);
const small = (count, required, extra = {}) => ({ ...C, GALAXY: { ...C.GALAXY, COUNT: count, required, ...extra } });

test('the master seed is 420 and the galaxy has exactly 8,000 systems, the same every time', () => {
  assert.equal(C.GALAXY.MASTER_SEED, 420);
  assert.equal(GALAXY.masterSeed, 420);
  assert.equal(GALAXY.systems.length, 8000);
  assert.deepEqual(generateGalaxy(), GALAXY);
  assert.deepEqual(GALAXY.systems.map((s) => s.index), Array.from({ length: 8000 }, (_, i) => i));
  assert.notDeepEqual(generateGalaxy(421).systems.map((s) => s.seed), GALAXY.systems.map((s) => s.seed), 'another master seed gives another galaxy');
});

test('golden: the galaxy for master seed 420 is frozen (version 1)', () => {
  assert.equal(GALAXY.version, 1);
  assert.deepEqual(GALAXY.systems.slice(0, 3).map((s) => [s.seed, s.name]), [[160249848, 'SS-3660'], [177027467, 'SS-1741'], [193805086, 'SS-0018']]);
  assert.deepEqual([GENESIS.index, GENESIS.seed], [3439, 726682375]);
});

test('every world type and every star kind appears at least once in the 8,000', () => {
  const seen = new Set();
  for (const sys of RECORDS) for (const t of systemTags(sys)) seen.add(t);
  const missing = REQUIRED_TAGS.filter((t) => !seen.has(t));
  assert.deepEqual(missing, []);
  for (const t of ['world:utopia', 'world:diamond', 'world:hycean', 'star:NS', 'star:OB', 'combo:triple', 'combo:circumbinary']) assert.ok(REQUIRED_TAGS.includes(t), t);
});

test('a missing kind is fixed by drawing another seed for an ordinary slot, and Genesis is never touched', () => {
  const plain = generateGalaxy(7, small(50, []));
  const fixed = generateGalaxy(7, small(50, ['world:diamond']));
  const hasDiamond = (g) => g.systems.some((s, i) => systemTags(systemOf(g, i, small(50, []))).has('world:diamond'));
  assert.equal(hasDiamond(plain), false, 'without the rule, this small galaxy has no Diamond world');
  assert.equal(hasDiamond(fixed), true);
  const changed = fixed.systems.filter((s, i) => s.seed !== plain.systems[i].seed);
  assert.equal(changed.length, 1);
  assert.equal(changed[0].genesis, false);
  assert.deepEqual(fixed.systems.find((s) => s.genesis), plain.systems.find((s) => s.genesis));
  assert.deepEqual(generateGalaxy(7, small(50, ['world:diamond'])), fixed, 'deterministic');
});

test('two missing kinds are both fixed, and the second never removes the first', () => {
  const req = ['world:diamond', 'world:hycean', 'combo:triple'];
  const g = generateGalaxy(7, small(50, req));
  const seen = new Set();
  g.systems.forEach((s, i) => { for (const t of systemTags(systemOf(g, i, small(50, req)))) seen.add(t); });
  for (const t of req) assert.ok(seen.has(t), t);
  assert.equal(g.systems.filter((s) => s.genesis).length, 1);
});

test('the Genesis belt, if it has one, lies beyond the last Utopia world', () => {
  const sys = RECORDS[GENESIS.index], last = sys.planets.filter((p) => p.type === 'utopia').pop();
  if (sys.belt) assert.ok(sys.belt.mid / C.UNITS_PER_AU >= last.au * C.BELT_CLEAR);
});

test('system names are not unique (4-digit designations), so the index is the key', () => {
  assert.equal(new Set(GALAXY.systems.map((s) => s.index)).size, 8000);
});

test('when a kind cannot be placed the build throws instead of returning an incomplete galaxy', () => {
  assert.throws(() => generateGalaxy(7, small(50, ['world:diamond'], { MAX_REDRAWS: 1 })), /no system with "world:diamond"/);
  assert.throws(() => generateGalaxy(7, small(50, ['world:nonexistent'], { MAX_REDRAWS: 20 })), /no system with/);
});

test('exactly one Genesis, named Genesis, unclaimed, and no other system is called that', () => {
  assert.equal(GALAXY.systems.filter((s) => s.genesis).length, 1);
  assert.equal(GENESIS.name, 'Genesis');
  assert.equal(GENESIS.faction, null);
  assert.equal(GALAXY.systems.filter((s) => s.name === 'Genesis').length, 1);
  assert.ok(GALAXY.systems.every((s) => s.faction === null), 'nothing is claimed at generation');
});

test('only Genesis has three Utopia worlds: no ordinary system comes close', () => {
  const counts = RECORDS.map((sys) => sys.planets.filter((p) => p.type === 'utopia').length);
  assert.equal(counts.filter((n) => n >= 3).length, 1);
  assert.equal(counts[GENESIS.index], 3);
  assert.ok(Math.max(...counts.filter((_, i) => i !== GENESIS.index)) <= 1);
});

test('Genesis: one G star, three Utopia worlds of 1.3 to 1.5 Earth radii in the habitable zone, the rest ordinary', () => {
  const sys = RECORDS[GENESIS.index], z = zones(sys.star), utopias = sys.planets.filter((p) => p.type === 'utopia');
  assert.equal(sys.genesis, true);
  assert.equal(sys.name, 'Genesis');
  assert.equal(sys.faction, null);
  assert.equal(sys.star.type, 'G');
  assert.equal(sys.companions.length, 0);
  assert.equal(utopias.length, 3);
  for (const u of utopias) {
    assert.ok(u.radiusE >= 1.3 && u.radiusE <= 1.5, `radius ${u.radiusE}`);
    assert.ok(u.au > z.hzIn && u.au < z.hzOut, `${u.au} AU outside the zone ${z.hzIn} to ${z.hzOut}`);
  }
  const exclude = new Set(C.GENESIS.exclude.filter((t) => t !== 'utopia'));
  assert.ok(sys.planets.every((p) => !exclude.has(p.type)), 'no Exotic world');
  assert.ok(sys.planets.length >= 4 && sys.planets.length <= 10);
});

test('Genesis: planets in order from the star, numbered, never closer than the spacing rules allow, moons named after their planet', () => {
  const sys = RECORDS[GENESIS.index], star = sys.star;
  sys.planets.forEach((p, i) => {
    assert.equal(p.id, i + 1);
    assert.equal(p.name, `Planet ${i + 1}`);
    p.moons.forEach((m) => assert.ok(m.name.startsWith(`${p.name} `), m.name));
    if (i === 0) return;
    const q = sys.planets[i - 1];
    assert.ok(p.au > q.au);
    const hill = Math.cbrt((p.massE + q.massE) * EARTH_PER_SUN / (3 * star.mass));
    const gap = 2 * (p.au - q.au) / (p.au + q.au) / hill, rule = GIANTS.includes(p.type) || GIANTS.includes(q.type) ? C.SPACING_GIANT : C.SPACING_SMALL;
    assert.ok(gap >= rule.min, `planets ${i} and ${i + 1}: ${gap.toFixed(1)} Hill radii`);
  });
});

test('Genesis is deterministic and does not change the ordinary generator', () => {
  assert.deepEqual(generateGenesis(GENESIS.seed), generateGenesis(GENESIS.seed));
  assert.notDeepEqual(generateGenesis(GENESIS.seed).planets.map((p) => p.au), generateGenesis(deriveSeed(GENESIS.seed, 'x')).planets.map((p) => p.au));
  assert.equal(generateSystem(C.HOME_SEED, C).genesis, undefined);
  assert.equal(RECORDS.filter((s) => s.genesis).length, 1);
});
