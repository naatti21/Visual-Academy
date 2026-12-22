import {test} from 'node:test';
import assert from 'node:assert/strict';

// Synthetic review fixture: not part of the application.
const average = values => values.reduce((a, b) => a + b, 0) / values.length;

test('synthetic average uses normal input', () => {
  assert.equal(average([2, 4]), 3);
});
