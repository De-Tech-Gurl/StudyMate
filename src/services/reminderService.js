import {
  formatTimeLabel,
  getLocalDateKey,
  isScheduleActiveOnDate,
  timeToMinutes,
} from '../utils/dateTime.js';

/**
 * Pure evaluator that inspects active schedules and unfinished resources
 * and returns new reminder objects (deduplicated by `dedupeKey`).
 */
export function evaluateNewReminders({
  schedules = [],
  resources = [],
  existingNotifications = [],
  now = new Date(),
}) {
  const existingKeys = new Set(existingNotifications.map((n) => n.dedupeKey).filter(Boolean));
  const resourceMap = new Map(resources.map((r) => [r.id, r]));
  const todayKey = getLocalDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const generated = [];

  for (const schedule of schedules) {
    if (!isScheduleActiveOnDate(schedule, now)) continue;
    const resource = resourceMap.get(schedule.resourceId);
    if (!resource || resource.status === 'completed' || resource.status === 'archived') continue;

    const startMinutes = timeToMinutes(schedule.startTime);
    const endMinutes = timeToMinutes(schedule.endTime);
    const advance = Math.max(0, Number(schedule.reminderMinutesBefore ?? 10));
    const unitLabel = resource.progressUnit === 'chapters' ? 'chapters' : 'pages';
    const diff = startMinutes - nowMinutes;

    // 1. Upcoming session reminder (within advance window)
    if (advance > 0 && diff > 0 && diff <= advance) {
      const dedupeKey = `upcoming:${schedule.id}:${todayKey}`;
      if (!existingKeys.has(dedupeKey)) {
        generated.push({
          dedupeKey,
          type: 'upcoming',
          title: `Upcoming: ${resource.title}`,
          message: `Starts at ${formatTimeLabel(schedule.startTime)} · Target ${schedule.targetUnits} ${unitLabel}.`,
          resourceId: resource.id,
          scheduleId: schedule.id,
          scheduledAt: now.toISOString(),
        });
      }
    }

    // 2. Session due now (inside session window)
    if (nowMinutes >= startMinutes && nowMinutes <= Math.max(startMinutes + 5, endMinutes)) {
      const dedupeKey = `due:${schedule.id}:${todayKey}`;
      if (!existingKeys.has(dedupeKey)) {
        generated.push({
          dedupeKey,
          type: 'due',
          title: `Study session due: ${resource.title}`,
          message: `${formatTimeLabel(schedule.startTime)}–${formatTimeLabel(schedule.endTime)} · Target ${schedule.targetUnits} ${unitLabel}.`,
          resourceId: resource.id,
          scheduleId: schedule.id,
          scheduledAt: now.toISOString(),
        });
      }
    }
  }

  // 3. Overdue unfinished resources (past target completion date)
  for (const resource of resources) {
    if (!resource.targetDate) continue;
    if (resource.status === 'completed' || resource.status === 'archived') continue;
    if (resource.targetDate < todayKey) {
      const dedupeKey = `overdue:${resource.id}:${todayKey}`;
      if (!existingKeys.has(dedupeKey)) {
        const remaining = Math.max(0, resource.totalUnits - resource.currentUnit);
        const unitLabel = resource.progressUnit === 'chapters' ? 'chapters' : 'pages';
        generated.push({
          dedupeKey,
          type: 'overdue',
          title: `Target date passed: ${resource.title}`,
          message: `${remaining} ${unitLabel} remaining. Consider adjusting your schedule or target date.`,
          resourceId: resource.id,
          scheduleId: null,
          scheduledAt: now.toISOString(),
        });
      }
    }
  }

  return generated;
}

export function isBrowserNotificationSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getBrowserNotificationPermission() {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return window.Notification.permission;
}

export async function requestBrowserNotificationPermission() {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return window.Notification.requestPermission();
}

export function showBrowserNotification(title, body) {
  if (!isBrowserNotificationSupported()) return;
  if (window.Notification.permission !== 'granted') return;
  try {
    new window.Notification(title, {
      body,
      icon: '/favicon.svg',
    });
  } catch {
    // Ignore notification display failures in sandboxed contexts.
  }
}
