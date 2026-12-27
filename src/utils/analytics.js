import { capOpenActiveIntervals, getActivityDurationInRange } from './activity.js';
import { getLocalDateKey } from './dateTime.js';

function startOfWeek(date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() + (start.getDay() === 0 ? -6 : 1 - start.getDay()));
  return start;
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function shiftDate(date, days) {
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() + days);
  return shifted;
}

function sumSessionSeconds(session) {
  return (session.activeIntervals || []).reduce((total, interval) => {
    const start = Date.parse(interval.startedAt);
    const end = Date.parse(interval.endedAt);
    if (!Number.isFinite(start) || !Number.isFinite(end)) return total;
    return total + Math.max(0, end - start) / 1000;
  }, 0);
}

function getDuration(sessions, field, startDate, endDate, nowMs) {
  return getActivityDurationInRange(
    sessions,
    field,
    getLocalDateKey(startDate),
    getLocalDateKey(endDate),
    nowMs,
    true,
  );
}

export function buildAnalytics({
  appSessions = [],
  studySessions = [],
  readingLogs = [],
  resources = [],
  tasks = [],
  inactivityThresholdSeconds = 300,
  now = new Date(),
} = {}) {
  const nowMs = now.getTime();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const weekStart = startOfWeek(today);
  const monthStart = startOfMonth(today);
  const cappedStudySessions = capOpenActiveIntervals(
    studySessions,
    inactivityThresholdSeconds,
    nowMs,
  );
  const chartData = Array.from({ length: 7 }, (_, index) => {
    const date = shiftDate(today, index - 6);
    const dateKey = getLocalDateKey(date);
    return {
      date: dateKey,
      day: date.toLocaleDateString(undefined, { weekday: 'short' }),
      studySeconds: getActivityDurationInRange(
        cappedStudySessions,
        'activeIntervals',
        dateKey,
        dateKey,
        nowMs,
        true,
      ),
      presenceSeconds: getActivityDurationInRange(
        appSessions,
        'presenceIntervals',
        dateKey,
        dateKey,
        nowMs,
        true,
      ),
    };
  });

  const pageCount = readingLogs.reduce((total, log) => {
    const resource = resources.find((item) => item.id === log.resourceId);
    return resource?.progressUnit === 'chapters' ? total : total + (Number(log.unitsCompleted) || 0);
  }, 0);
  const chapterCount = readingLogs.reduce((total, log) => {
    const resource = resources.find((item) => item.id === log.resourceId);
    return resource?.progressUnit === 'chapters'
      ? total + (Number(log.unitsCompleted) || 0)
      : total;
  }, 0);
  const sessionDurations = cappedStudySessions.map(sumSessionSeconds).filter((value) => value > 0);
  const averageSessionSeconds = sessionDurations.length
    ? sessionDurations.reduce((total, value) => total + value, 0) / sessionDurations.length
    : 0;
  const longestSessionSeconds = Math.max(0, ...sessionDurations);
  const completedTasks = tasks.filter((task) => Boolean(task.completedAt)).length;
  const completedResources = resources.filter((resource) => resource.status === 'completed').length;
  const libraryProgress = resources.length
    ? (resources.reduce((total, resource) => {
        const totalUnits = Number(resource.totalUnits) || 0;
        const currentUnit = Number(resource.currentUnit) || 0;
        return total + (totalUnits > 0 ? Math.min(totalUnits, currentUnit) / totalUnits : 0);
      }, 0) /
        resources.length) *
      100
    : 0;

  return {
    chartData,
    periods: {
      today: {
        studySeconds: getDuration(cappedStudySessions, 'activeIntervals', today, today, nowMs),
        presenceSeconds: getDuration(appSessions, 'presenceIntervals', today, today, nowMs),
      },
      week: {
        studySeconds: getDuration(cappedStudySessions, 'activeIntervals', weekStart, today, nowMs),
        presenceSeconds: getDuration(appSessions, 'presenceIntervals', weekStart, today, nowMs),
      },
      month: {
        studySeconds: getDuration(cappedStudySessions, 'activeIntervals', monthStart, today, nowMs),
        presenceSeconds: getDuration(appSessions, 'presenceIntervals', monthStart, today, nowMs),
      },
    },
    reading: { pageCount, chapterCount },
    sessions: {
      count: sessionDurations.length,
      averageSeconds: averageSessionSeconds,
      longestSeconds: longestSessionSeconds,
    },
    tasks: {
      completed: completedTasks,
      total: tasks.length,
    },
    library: {
      completedResources: completedResources,
      totalResources: resources.length,
      averageProgressPercent: libraryProgress,
    },
  };
}
