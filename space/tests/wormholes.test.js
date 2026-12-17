// The wormhole network (docs/vault/Generation-Rules.md, "Wormhole network"; Commander 2026-12-16): two-way, connected, 1 to 6 links
// per system, derived from the master seed. Fixed seeds only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../core/config.js';
import { generateGalaxy } from '../core/galaxy.js';
import { wormholeLinks, linkKey } from '../core/wormholes.js';

const GALAXY = generateGalaxy();
const NET = wormholeLinks(GALAXY);
const GENESIS = GALAXY.systems.findIndex((s) => s.genesis);
const edges = () => new Set(NET.links.flatMap((l, a) => l.filter((b) => b > a).map((b) => linkKey(a, b))));

test('the network is the same every time for a master seed, and another seed gives another network', () => {
  assert.deepEqual(wormholeLinks(GALAXY), NET);
  assert.notDeepEqual(wormholeLinks(generateGalaxy(421)).links, NET.links);
  assert.equal(NET.links.length, 8000);
});

test('links are two-way, never to the system itself, never twice', () => {
  NET.links.forEach((list, a) => {
    assert.equal(new Set(list).size, list.length, `system ${a} lists a link twice`);
    assert.deepEqual([...list], [...list].sort((x, y) => x - y));
    for (const b of list) {
      assert.notEqual(a, b, `system ${a} links to itself`);
      assert.ok(NET.links[b].includes(a), `${a} links to ${b} but not back`);
    }
  });
});

test('every system has 1 to 6 links', () => {
  for (const [i, list] of NET.links.entries()) assert.ok(list.length >= C.WORMHOLES.minLinks && list.length <= C.WORMHOLES.maxLinks, `system ${i}: ${list.length}`);
});

test('the whole network is connected: every system can be reached from every other', () => {
  const seen = new Set([0]), todo = [0];
  while (todo.length) for (const y of NET.links[todo.pop()]) if (!seen.has(y)) { seen.add(y); todo.push(y); }
  assert.equal(seen.size, 8000);
});

test('the link counts follow the weights (mean about 3.1)', () => {
  const counts = Array(C.WORMHOLES.maxLinks + 1).fill(0);
  for (const l of NET.links) counts[l.length]++;
  const total = C.WORMHOLES.degreeWeights.reduce((x, w) => x + w, 0);
  C.WORMHOLES.degreeWeights.forEach((w, k) => assert.ok(Math.abs(counts[k + 1] / 8000 - w / total) < 0.015, `${k + 1} links: ${counts[k + 1]}`));
  const mean = NET.links.reduce((s, l) => s + l.length, 0) / 8000;
  assert.ok(mean > 2.9 && mean < 3.3, `mean ${mean}`);
});

test('Genesis has an ordinary number of links', () => {
  assert.ok(NET.links[GENESIS].length >= 1 && NET.links[GENESIS].length <= 6);
});

test('golden: the network for master seed 420 is frozen (version 1)', () => {
  assert.equal(NET.version, 1);
  assert.equal(edges().size, 12409);
  assert.deepEqual(NET.links[1], [138, 1555, 3029]);
  assert.deepEqual(NET.links[GENESIS], [1377, 5062, 7149, 7524]);
});

test('a small galaxy with a tight cap still links up, within the limits', () => {
  const small = generateGalaxy(7, { ...C, GALAXY: { ...C.GALAXY, COUNT: 30, required: [] } });
  const net = wormholeLinks(small, { ...C, WORMHOLES: { ...C.WORMHOLES, maxLinks: 2, degreeWeights: [1, 1] } });
  net.links.forEach((l) => assert.ok(l.length >= 1 && l.length <= 2));
  const seen = new Set([0]), todo = [0];
  while (todo.length) for (const y of net.links[todo.pop()]) if (!seen.has(y)) { seen.add(y); todo.push(y); }
  assert.equal(seen.size, 30);
});
