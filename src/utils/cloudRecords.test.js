import assert from 'node:assert/strict';
import test from 'node:test';
import { groupCloudStudyRecords } from './cloudRecords.js';

test('groups account records by IndexedDB collection', () => {
  const grouped = groupCloudStudyRecords([
    {
      collection: 'tasks',
      record_id: 'task-1',
      payload: { id: 'task-1', title: 'Review notes' },
    },
  ]);

  assert.deepEqual(grouped.tasks, [{ id: 'task-1', title: 'Review notes' }]);
  assert.deepEqual(grouped.resources, []);
});

test('rejects cloud records that do not match the app collection and record id', () => {
  assert.throws(
    () => groupCloudStudyRecords([{
      collection: 'unknown',
      record_id: 'task-1',
      payload: { id: 'task-1' },
    }]),
    /unsupported or invalid/,
  );
  assert.throws(
    () => groupCloudStudyRecords([{
      collection: 'tasks',
      record_id: 'task-1',
      payload: { id: 'another-task' },
    }]),
    /unsupported or invalid/,
  );
});
