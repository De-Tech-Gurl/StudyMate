import assert from 'node:assert/strict';
import test from 'node:test';
import { getProgressStats } from './progress.js';

test('calculates completed and remaining pages for a resource', () => {
  assert.deepEqual(getProgressStats(120, 300), {
    current: 120,
    total: 300,
    remaining: 180,
    percentage: 40,
    isCompleted: false,
  });
});

test('clamps progress at the resource total and handles an empty total', () => {
  assert.deepEqual(getProgressStats(12, 10), {
    current: 10,
    total: 10,
    remaining: 0,
    percentage: 100,
    isCompleted: true,
  });
  assert.deepEqual(getProgressStats(3, 0), {
    current: 3,
    total: 0,
    remaining: 0,
    percentage: 0,
    isCompleted: false,
  });
});
