import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatWeekdaysSummary,
  getCurrentWeekDays,
  isScheduleActiveOnDate,
} from './dateTime.js';

test('summarizes weekday and daily recurrence patterns', () => {
  assert.equal(formatWeekdaysSummary([1, 2, 3, 4, 5]), 'Weekdays');
  assert.equal(formatWeekdaysSummary([0, 1, 2, 3, 4, 5, 6]), 'Daily');
});

test('builds a Monday-first week and marks its reference day', () => {
  const referenceDate = new Date(2026, 4, 6, 12);
  const days = getCurrentWeekDays(referenceDate);

  assert.equal(days[0].date.getDay(), 1);
  assert.equal(days[2].date.getDay(), 3);
  assert.equal(days.filter((day) => day.isToday).length, 1);
  assert.equal(days[2].isToday, true);
});

test('only treats active schedules as recurring through their completion date', () => {
  const schedule = {
    active: true,
    weekdays: [1, 3, 5],
    completionDate: '2026-05-08',
  };

  assert.equal(isScheduleActiveOnDate(schedule, new Date(2026, 4, 6, 12)), true);
  assert.equal(isScheduleActiveOnDate(schedule, new Date(2026, 4, 11, 12)), false);
  assert.equal(
    isScheduleActiveOnDate({ ...schedule, active: false }, new Date(2026, 4, 6, 12)),
    false,
  );
});
