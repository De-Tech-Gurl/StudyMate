export const DEFAULT_INACTIVITY_THRESHOLD_SECONDS = 300;
export const MIN_INACTIVITY_THRESHOLD_SECONDS = 60;
export const MAX_INACTIVITY_THRESHOLD_SECONDS = 3600;

export function calculateActiveInterval(
  session,
  { lastTickAt, now, isVisible, inactivityThresholdSeconds },
) {
  if (!isVisible) {
    return { seconds: 0, pauseReason: 'hidden', activeUntil: lastTickAt };
  }

  const parsedStart = Date.parse(session.startedAt);
  const parsedActivity = Date.parse(session.lastActivityAt);
  const startedAt = Number.isFinite(parsedStart) ? parsedStart : lastTickAt;
  const lastActivityAt = Number.isFinite(parsedActivity) ? parsedActivity : startedAt;
  const intervalStart = Math.max(lastTickAt, startedAt);
  const inactivityDeadline = lastActivityAt + inactivityThresholdSeconds * 1000;
  const activeUntil = Math.max(intervalStart, Math.min(now, inactivityDeadline));

  return {
    seconds: Math.max(0, activeUntil - intervalStart) / 1000,
    pauseReason: now >= inactivityDeadline ? 'inactive' : null,
    activeUntil,
  };
}

export function reconcileRecoveredStudySession(
  session,
  inactivityThresholdSeconds,
  nowMs = Date.now(),
) {
  const lastSeenAt = session.lastSeenAt || session.startedAt;
  const lastSeenMs = Date.parse(lastSeenAt);
  const lastActivityMs = Date.parse(session.lastActivityAt || session.startedAt);
  const startedMs = Date.parse(session.startedAt);
  const safeLastSeenMs = Number.isFinite(lastSeenMs)
    ? lastSeenMs
    : Number.isFinite(startedMs)
      ? startedMs
      : nowMs;
  const safeStartedMs = Number.isFinite(startedMs) ? startedMs : safeLastSeenMs;
  const inactivityDeadline =
    (Number.isFinite(lastActivityMs) ? lastActivityMs : safeLastSeenMs) +
    inactivityThresholdSeconds * 1000;
  const reconciledEnd = new Date(
    Math.max(safeStartedMs, Math.min(safeLastSeenMs, inactivityDeadline)),
  ).toISOString();

  return { lastSeenAt, reconciledEnd };
}

export function capOpenActiveIntervals(sessions, inactivityThresholdSeconds, nowMs) {
  return sessions.map((session) => {
    if (session.status !== 'active') return session;
    const lastActivityAt = Date.parse(session.lastActivityAt);
    if (
      !Number.isFinite(lastActivityAt) ||
      !Number.isFinite(inactivityThresholdSeconds) ||
      inactivityThresholdSeconds < 0
    ) {
      return session;
    }

    const inactivityDeadline = lastActivityAt + inactivityThresholdSeconds * 1000;
    return {
      ...session,
      activeIntervals: (session.activeIntervals || []).map((interval) => {
        if (interval.endedAt) return interval;
        const intervalStart = Date.parse(interval.startedAt);
        if (!Number.isFinite(intervalStart)) return interval;
        return {
          ...interval,
          endedAt: new Date(
            Math.max(intervalStart, Math.min(nowMs, inactivityDeadline)),
          ).toISOString(),
        };
      }),
    };
  });
}

export function getActivityDurationInRange(
  sessions,
  intervalField,
  startDate,
  endDate,
  now = Date.now(),
  mergeOverlaps = false,
) {
  const rangeStart = new Date(`${startDate}T00:00:00`).getTime();
  const rangeEnd = new Date(`${endDate}T00:00:00`);
  rangeEnd.setDate(rangeEnd.getDate() + 1);
  const rangeEndMs = rangeEnd.getTime();
  const clippedIntervals = [];

  for (const session of sessions) {
    for (const interval of session[intervalField] || []) {
      const intervalStart = Date.parse(interval.startedAt);
      const intervalEnd = interval.endedAt ? Date.parse(interval.endedAt) : now;
      if (!Number.isFinite(intervalStart) || !Number.isFinite(intervalEnd)) continue;

      const clippedStart = Math.max(intervalStart, rangeStart);
      const clippedEnd = Math.min(intervalEnd, rangeEndMs);
      if (clippedEnd > clippedStart) {
        clippedIntervals.push([clippedStart, clippedEnd]);
      }
    }
  }

  if (!mergeOverlaps) {
    return clippedIntervals.reduce((total, [start, end]) => total + end - start, 0) / 1000;
  }

  clippedIntervals.sort((a, b) => a[0] - b[0]);
  let totalMilliseconds = 0;
  let currentStart = null;
  let currentEnd = null;

  for (const [start, end] of clippedIntervals) {
    if (currentStart === null) {
      currentStart = start;
      currentEnd = end;
    } else if (start <= currentEnd) {
      currentEnd = Math.max(currentEnd, end);
    } else {
      totalMilliseconds += currentEnd - currentStart;
      currentStart = start;
      currentEnd = end;
    }
  }

  if (currentStart !== null) totalMilliseconds += currentEnd - currentStart;
  return totalMilliseconds / 1000;
}

export function formatDuration(seconds = 0) {
  const totalSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainder = totalSeconds % 60;

  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${remainder}s`;
}
