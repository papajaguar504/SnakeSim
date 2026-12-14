// Choosing the system from the web address.
import test from 'node:test';
import assert from 'node:assert/strict';
import { seedFromQuery } from '../core/rng.js';
import { CONFIG } from '../core/config.js';

test('a whole number in the address picks that system', () => {
  assert.equal(seedFromQuery('?seed=123', 481), 123);
  assert.equal(seedFromQuery('?seed=0', 481), 0);
  assert.equal(seedFromQuery('?x=1&seed=4294967295&y=2', 481), 4294967295);
});

test('no seed, or anything that is not a usable one, gives the home system', () => {
  for (const query of ['', '?', '?seed=', '?seed=abc', '?seed=-5', '?seed=1.5', '?seed=1e3', '?seed=12a', '?seed=%20', '?seed=4294967296', '?myseed=7']) {
    assert.equal(seedFromQuery(query, 481), 481, query);
  }
  assert.equal(CONFIG.HOME_SEED, 481);
});
