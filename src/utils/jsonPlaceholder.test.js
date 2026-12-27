import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeJsonPlaceholderTodos } from './jsonPlaceholder.js';

test('normalizes valid todo samples and enforces the requested limit', () => {
  const todos = Array.from({ length: 3 }, (_, index) => ({
    id: index + 1,
    title: ` Sample task ${index + 1} `,
    completed: index === 0,
    userId: 1,
  }));

  assert.deepEqual(normalizeJsonPlaceholderTodos(todos, 2), [
    { id: 1, title: 'Sample task 1', completed: true },
    { id: 2, title: 'Sample task 2', completed: false },
  ]);
});

test('rejects invalid JSONPlaceholder payloads instead of silently displaying empty data', () => {
  assert.throws(
    () => normalizeJsonPlaceholderTodos({ todos: [] }),
    /unexpected todo list/,
  );
  assert.throws(
    () => normalizeJsonPlaceholderTodos([{ id: 1, title: '', completed: false }]),
    /invalid format/,
  );
});
