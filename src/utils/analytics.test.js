import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAnalytics } from './analytics.js';
import { getLocalDateKey } from './dateTime.js';

test('builds weekly activity totals and caps an open study interval at inactivity', () => {
  const now = new Date(2026, 5, 17, 10, 30);
  const activeStartedAt = new Date(2026, 5, 17, 10, 0).toISOString();
  const activeLastSeenAt = new Date(2026, 5, 17, 10, 20).toISOString();
  const presenceStartedAt = new Date(2026, 5, 17, 9, 0).toISOString();
  const result = buildAnalytics({
    now,
    inactivityThresholdSeconds: 300,
    studySessions: [
      {
        status: 'active',
        lastActivityAt: activeLastSeenAt,
        activeIntervals: [{ startedAt: activeStartedAt, endedAt: null }],
      },
    ],
    appSessions: [
      {
        presenceIntervals: [{
          startedAt: presenceStartedAt,
          endedAt: new Date(2026, 5, 17, 10, 0).toISOString(),
        }],
      },
    ],
  });

  assert.equal(result.periods.today.studySeconds, 25 * 60);
  assert.equal(result.periods.week.studySeconds, 25 * 60);
  assert.equal(result.periods.today.presenceSeconds, 60 * 60);
  assert.equal(result.chartData.length, 7);
  assert.equal(result.chartData.at(-1).date, getLocalDateKey(now));
});

test('summarizes reading units, session lengths, tasks, and library progress', () => {
  const now = new Date(2026, 5, 17, 12);
  const result = buildAnalytics({
    now,
    resources: [
      { id: 'book', progressUnit: 'pages', currentUnit: 50, totalUnits: 100, status: 'active' },
      { id: 'notes', progressUnit: 'chapters', currentUnit: 2, totalUnits: 4, status: 'completed' },
    ],
    readingLogs: [
      { resourceId: 'book', unitsCompleted: 12 },
      { resourceId: 'notes', unitsCompleted: 3 },
    ],
    studySessions: [
      {
        status: 'completed',
        activeIntervals: [{
          startedAt: new Date(2026, 5, 17, 9).toISOString(),
          endedAt: new Date(2026, 5, 17, 10).toISOString(),
        }],
      },
    ],
    tasks: [{ completedAt: new Date(2026, 5, 17, 11).toISOString() }, {}],
  });

  assert.deepEqual(result.reading, { pageCount: 12, chapterCount: 3 });
  assert.deepEqual(result.sessions, {
    count: 1,
    averageSeconds: 3600,
    longestSeconds: 3600,
  });
  assert.deepEqual(result.tasks, { completed: 1, total: 2 });
  assert.equal(result.library.completedResources, 1);
  assert.equal(result.library.totalResources, 2);
  assert.equal(result.library.averageProgressPercent, 50);
});
