// The sky settings. Its look is judged by eye; this holds what was decided.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VIEW } from '../core/config.js';

test('the nebula sky stays subtle and has its four gas and dust colours', () => {
  assert.ok(VIEW.NEBULA.strength > 0 && VIEW.NEBULA.strength <= 0.45, 'subtle: the Commander picked it');
  assert.deepEqual(Object.keys(VIEW.NEBULA.colors), ['hydrogen', 'hot', 'oxygen', 'reflection']);
});
