import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateNewReminders } from './reminderService.js';

const monday = new Date(2026, 4, 4);

const resource = {
  id: 'resource-1',
  title: 'Study Biology',
  status: 'active',
  progressUnit: 'pages',
  totalUnits: 100,
  currentUnit: 40,
};

const schedule = {
  id: 'schedule-1',
  resourceId: resource.id,
  active: true,
  weekdays: [1],
  startTime: '10:00',
  endTime: '11:00',
  targetUnits: 20,
  reminderMinutesBefore: 10,
};

test('creates an upcoming reminder inside its advance window and deduplicates it', () => {
  const now = new Date(monday);
  now.setHours(9, 55, 0, 0);

  const firstRun = evaluateNewReminders({
    schedules: [schedule],
    resources: [resource],
    now,
  });
  const secondRun = evaluateNewReminders({
    schedules: [schedule],
    resources: [resource],
    existingNotifications: [{ dedupeKey: firstRun[0].dedupeKey }],
    now,
  });

  assert.equal(firstRun.length, 1);
  assert.equal(firstRun[0].type, 'upcoming');
  assert.match(firstRun[0].message, /Target 20 pages/);
  assert.deepEqual(secondRun, []);
});

test('creates due and overdue reminders without notifying for completed resources', () => {
  const now = new Date(monday);
  now.setHours(10, 15, 0, 0);

  const reminders = evaluateNewReminders({
    schedules: [schedule],
    resources: [
      { ...resource, targetDate: '2026-05-03' },
      { ...resource, id: 'completed', status: 'completed', targetDate: '2026-05-03' },
    ],
    now,
  });

  assert.deepEqual(reminders.map((reminder) => reminder.type).sort(), ['due', 'overdue']);
  assert.ok(reminders.find((reminder) => reminder.type === 'overdue').message.includes('60 pages'));
});
