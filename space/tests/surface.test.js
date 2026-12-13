// The surface settings: every planet type has a painted surface.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VIEW } from '../core/config.js';
import { TYPES } from '../core/planets.js';

test('every planet type has a surface recipe with colours', () => {
  assert.deepEqual(Object.keys(VIEW.SURFACE.kinds).sort(), Object.keys(TYPES).sort());
  for (const [name, kind] of Object.entries(VIEW.SURFACE.kinds)) {
    assert.ok(kind.paint, name);
    for (const hex of Object.values(kind.colors)) assert.ok(hex >= 0 && hex <= 0xffffff, name);
  }
});
