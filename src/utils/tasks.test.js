import assert from 'node:assert/strict';
import test from 'node:test';
import { getTaskStatus, sortTasksByDeadline } from './tasks.js';

const today = '2026-06-17';

test('completed tasks are not marked overdue even if their deadline passed', () => {
  assert.equal(
    getTaskStatus({ dueDate: '2026-06-16', completedAt: '2026-06-16T12:00:00.000Z' }, today),
    'completed',
  );
  assert.equal(getTaskStatus({ dueDate: '2026-06-16' }, today), 'overdue');
  assert.equal(getTaskStatus({ dueDate: today }, today), 'pending');
});

test('sorts open and overdue tasks by due date before completed and undated tasks', () => {
  const sorted = sortTasksByDeadline([
    { id: 'done', dueDate: '2026-06-15', completedAt: '2026-06-16T12:00:00.000Z' },
    { id: 'later', dueDate: '2026-06-19' },
    { id: 'overdue', dueDate: '2026-06-16' },
    { id: 'undated' },
  ], today);

  assert.deepEqual(sorted.map((task) => task.id), ['overdue', 'later', 'undated', 'done']);
});
