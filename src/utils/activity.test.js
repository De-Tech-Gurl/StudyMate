import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateActiveInterval,
  formatDuration,
  getActivityDurationInRange,
  reconcileRecoveredStudySession,
} from './activity.js';

const session = {
  startedAt: '2026-06-15T10:00:00.000Z',
  lastActivityAt: '2026-06-15T10:00:00.000Z',
};

test('caps active time at the inactivity deadline', () => {
  const result = calculateActiveInterval(session, {
    lastTickAt: Date.parse('2026-06-15T10:04:00.000Z'),
    now: Date.parse('2026-06-15T10:06:00.000Z'),
    isVisible: true,
    inactivityThresholdSeconds: 300,
  });

  assert.equal(result.seconds, 60);
  assert.equal(result.pauseReason, 'inactive');
  assert.equal(result.activeUntil, Date.parse('2026-06-15T10:05:00.000Z'));
});

test('does not count active time while the page is hidden', () => {
  const result = calculateActiveInterval(session, {
    lastTickAt: Date.parse('2026-06-15T10:00:00.000Z'),
    now: Date.parse('2026-06-15T10:01:00.000Z'),
    isVisible: false,
    inactivityThresholdSeconds: 300,
  });

  assert.equal(result.seconds, 0);
  assert.equal(result.pauseReason, 'hidden');
});

test('recovers an interrupted session no later than its inactivity deadline', () => {
  const result = reconcileRecoveredStudySession(
    {
      startedAt: '2026-06-15T10:00:00.000Z',
      lastActivityAt: '2026-06-15T10:05:00.000Z',
      lastSeenAt: '2026-06-15T10:30:00.000Z',
    },
    300,
  );

  assert.equal(result.lastSeenAt, '2026-06-15T10:30:00.000Z');
  assert.equal(result.reconciledEnd, '2026-06-15T10:10:00.000Z');
});

test('splits a presence interval across local calendar days', () => {
  const start = new Date(2026, 5, 15, 23, 59);
  const end = new Date(2026, 5, 16, 0, 1);
  const sessions = [
    {
      presenceIntervals: [
        { startedAt: start.toISOString(), endedAt: end.toISOString() },
      ],
    },
  ];

  assert.equal(
    getActivityDurationInRange(
      sessions,
      'presenceIntervals',
      '2026-06-15',
      '2026-06-15',
      end.getTime(),
    ),
    60,
  );
  assert.equal(
    getActivityDurationInRange(
      sessions,
      'presenceIntervals',
      '2026-06-16',
      '2026-06-16',
      end.getTime(),
    ),
    60,
  );
});

test('deduplicates overlapping presence intervals from multiple tabs', () => {
  const sessions = [
    {
      presenceIntervals: [
        { startedAt: '2026-06-15T10:00:00.000Z', endedAt: '2026-06-15T10:05:00.000Z' },
      ],
    },
    {
      presenceIntervals: [
        { startedAt: '2026-06-15T10:03:00.000Z', endedAt: '2026-06-15T10:08:00.000Z' },
      ],
    },
  ];

  assert.equal(
    getActivityDurationInRange(
      sessions,
      'presenceIntervals',
      '2026-06-15',
      '2026-06-15',
      Date.parse('2026-06-15T10:08:00.000Z'),
      true,
    ),
    480,
  );
});

test('formats durations at minute and hour boundaries', () => {
  assert.equal(formatDuration(59), '59s');
  assert.equal(formatDuration(65), '1m');
  assert.equal(formatDuration(3660), '1h 1m');
});
