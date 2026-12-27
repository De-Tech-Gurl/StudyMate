import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  getAllActivityEvents,
  getAllAppSessions,
  getAllStudySessions,
  saveActivityEventRecord,
  saveAppSessionRecord,
  saveStudySessionRecord,
} from '../services/storage.js';
import {
  calculateActiveInterval,
  DEFAULT_INACTIVITY_THRESHOLD_SECONDS,
  MAX_INACTIVITY_THRESHOLD_SECONDS,
  MIN_INACTIVITY_THRESHOLD_SECONDS,
} from '../utils/activity.js';

const ACTIVITY_PREFERENCES_KEY = 'studymate_activity_preferences_v1';
const ACTIVITY_RECOVERY_CHANNEL = 'studymate-activity-recovery';
const CHECKPOINT_INTERVAL_MS = 5000;
const MAX_ACTIVITY_EVENTS = 500;

function readActivityPreferences() {
  try {
    const raw = window.localStorage.getItem(ACTIVITY_PREFERENCES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const threshold = Number(parsed.inactivityThresholdSeconds);

    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      inactivityThresholdSeconds: Number.isInteger(threshold)
        ? Math.min(
            MAX_INACTIVITY_THRESHOLD_SECONDS,
            Math.max(MIN_INACTIVITY_THRESHOLD_SECONDS, threshold),
          )
        : DEFAULT_INACTIVITY_THRESHOLD_SECONDS,
    };
  } catch {
    return {
      enabled: true,
      inactivityThresholdSeconds: DEFAULT_INACTIVITY_THRESHOLD_SECONDS,
    };
  }
}

function closeLastInterval(intervals = [], endedAt) {
  const next = [...intervals];
  const last = next[next.length - 1];
  if (last && !last.endedAt) {
    next[next.length - 1] = { ...last, endedAt };
  }
  return next;
}

function sumIntervalSeconds(intervals = []) {
  return intervals.reduce((total, interval) => {
    const start = Date.parse(interval.startedAt);
    const end = interval.endedAt ? Date.parse(interval.endedAt) : NaN;
    if (!Number.isFinite(start) || !Number.isFinite(end)) return total;
    return total + Math.max(0, end - start) / 1000;
  }, 0);
}

function sortNewestFirst(items, field) {
  return [...items].sort((a, b) => (b[field] || '').localeCompare(a[field] || ''));
}

function replaceById(items, record, field) {
  return sortNewestFirst(
    [record, ...items.filter((item) => item.id !== record.id)],
    field,
  );
}

export function useActivityTracker() {
  const location = useLocation();
  const [activityPreferences, setActivityPreferences] = useState(readActivityPreferences);
  const activityPreferencesRef = useRef(activityPreferences);
  const [appSessions, setAppSessions] = useState([]);
  const [studySessions, setStudySessions] = useState([]);
  const [activityEvents, setActivityEvents] = useState([]);
  const [currentAppSession, setCurrentAppSession] = useState(null);
  const [activeStudySession, setActiveStudySession] = useState(null);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityStorageReady, setActivityStorageReady] = useState(false);
  const [activityError, setActivityError] = useState('');

  const appSessionRef = useRef(null);
  const studySessionRef = useRef(null);
  const visibleRef = useRef(false);
  const lastPresenceCheckpointRef = useRef(null);
  const lastStudyTickRef = useRef(0);
  const lastActivityAtRef = useRef(null);
  const flushPromiseRef = useRef(null);
  const closePromiseRef = useRef(null);
  const startPromiseRef = useRef(null);
  const resumingStudySessionRef = useRef(false);
  const checkingInteractionRef = useRef(false);
  const lastResourcePathRef = useRef('');

  useEffect(() => {
    activityPreferencesRef.current = activityPreferences;
  }, [activityPreferences]);

  const publishAppSession = useCallback((session) => {
    appSessionRef.current = session;
    setCurrentAppSession(session);
    setAppSessions((prev) => replaceById(prev, session, 'startedAt'));
  }, []);

  const publishStudySession = useCallback((session) => {
    studySessionRef.current = session;
    lastActivityAtRef.current = session.lastActivityAt;
    setActiveStudySession(session);
    setStudySessions((prev) => replaceById(prev, session, 'startedAt'));
  }, []);

  const recordActivityEvent = useCallback(async (eventType, details = {}) => {
    const event = await saveActivityEventRecord({
      appSessionId: details.appSessionId ?? appSessionRef.current?.id,
      studySessionId: details.studySessionId ?? studySessionRef.current?.id,
      resourceId: details.resourceId,
      eventType,
      metadata: details.metadata,
      timestamp: details.timestamp,
    });
    setActivityEvents((prev) =>
      sortNewestFirst([event, ...prev.filter((item) => item.id !== event.id)], 'timestamp')
        .slice(0, MAX_ACTIVITY_EVENTS),
    );
    return event;
  }, []);

  const flushActivity = useCallback(
    async (now = Date.now()) => {
      if (flushPromiseRef.current) return flushPromiseRef.current;

      const operation = (async () => {
        const timestamp = new Date(now).toISOString();
        const appSession = appSessionRef.current;

        if (appSession) {
          const checkpoint = lastPresenceCheckpointRef.current;
          const presenceDelta =
            visibleRef.current && checkpoint !== null
              ? Math.max(0, (now - checkpoint) / 1000)
              : 0;
          const savedAppSession = await saveAppSessionRecord({
            ...appSession,
            lastSeenAt: timestamp,
            presenceDurationSeconds:
              appSession.presenceDurationSeconds + presenceDelta,
          });
          if (appSessionRef.current?.id === savedAppSession.id) {
            publishAppSession(savedAppSession);
            lastPresenceCheckpointRef.current = visibleRef.current ? now : null;
          }
        }

        const studySession = studySessionRef.current;
        if (studySession?.status === 'active') {
          const sessionForCalculation = {
            ...studySession,
            lastActivityAt: lastActivityAtRef.current || studySession.lastActivityAt,
          };
          const interval = calculateActiveInterval(sessionForCalculation, {
            lastTickAt: lastStudyTickRef.current,
            now,
            isVisible: visibleRef.current,
            inactivityThresholdSeconds:
              activityPreferencesRef.current.inactivityThresholdSeconds,
          });
          let activeIntervals = studySession.activeIntervals || [];

          if (interval.pauseReason) {
            activeIntervals = closeLastInterval(
              activeIntervals,
              new Date(interval.activeUntil).toISOString(),
            );
          }

          const savedStudySession = await saveStudySessionRecord({
            ...studySession,
            lastActivityAt: sessionForCalculation.lastActivityAt,
            lastSeenAt: timestamp,
            activeDurationSeconds: studySession.activeDurationSeconds + interval.seconds,
            activeIntervals,
            status: interval.pauseReason ? 'paused' : 'active',
            pauseReason: interval.pauseReason || '',
          });
          publishStudySession(savedStudySession);
          lastStudyTickRef.current = now;

          if (interval.pauseReason) {
            await recordActivityEvent('study-paused', {
              appSessionId: savedStudySession.appSessionId,
              studySessionId: savedStudySession.id,
              resourceId: savedStudySession.resourceId,
              metadata: { reason: interval.pauseReason },
              timestamp,
            });
          }
        } else {
          lastStudyTickRef.current = now;
        }
      })();

      flushPromiseRef.current = operation;
      try {
        return await operation;
      } finally {
        if (flushPromiseRef.current === operation) {
          flushPromiseRef.current = null;
        }
      }
    },
    [publishAppSession, publishStudySession, recordActivityEvent],
  );

  const updateActivityPreferences = useCallback((updates) => {
    const previous = activityPreferencesRef.current;
    let threshold = previous.inactivityThresholdSeconds;

    if (updates.inactivityThresholdSeconds !== undefined) {
      threshold = Number(updates.inactivityThresholdSeconds);
      if (
        !Number.isInteger(threshold) ||
        threshold < MIN_INACTIVITY_THRESHOLD_SECONDS ||
        threshold > MAX_INACTIVITY_THRESHOLD_SECONDS
      ) {
        throw new Error('Choose an inactivity threshold between 1 and 60 minutes.');
      }
    }

    const next = {
      enabled:
        typeof updates.enabled === 'boolean' ? updates.enabled : previous.enabled,
      inactivityThresholdSeconds: threshold,
    };

    try {
      window.localStorage.setItem(ACTIVITY_PREFERENCES_KEY, JSON.stringify(next));
    } catch {
      throw new Error(
        'Could not save activity preferences. Check that browser storage is available.',
      );
    }

    activityPreferencesRef.current = next;
    setActivityPreferences(next);
    return next;
  }, []);

  const resumeStudySession = useCallback(
    async ({ automatic = false } = {}) => {
      if (resumingStudySessionRef.current) return studySessionRef.current;
      const existing = studySessionRef.current;
      if (!existing || existing.status !== 'paused') return existing;
      if (!activityPreferencesRef.current.enabled || !appSessionRef.current) {
        throw new Error('Enable activity tracking before resuming a study session.');
      }
      if (!visibleRef.current) {
        throw new Error('Return to the StudyMate tab before resuming a study session.');
      }

      resumingStudySessionRef.current = true;
      try {
        const now = Date.now();
        const timestamp = new Date(now).toISOString();
        const resumed = await saveStudySessionRecord({
          ...existing,
          appSessionId: appSessionRef.current.id,
          status: 'active',
          pauseReason: '',
          lastActivityAt: timestamp,
          lastSeenAt: timestamp,
          activeIntervals: [
            ...(existing.activeIntervals || []),
            { startedAt: timestamp, endedAt: null },
          ],
        });
        lastStudyTickRef.current = now;
        publishStudySession(resumed);
        await recordActivityEvent('study-resumed', {
          appSessionId: resumed.appSessionId,
          studySessionId: resumed.id,
          resourceId: resumed.resourceId,
          metadata: automatic ? { reason: existing.pauseReason } : {},
          timestamp,
        });
        return resumed;
      } finally {
        resumingStudySessionRef.current = false;
      }
    },
    [publishStudySession, recordActivityEvent],
  );

  const startStudySession = useCallback(
    async (resourceId, resourceTitle = '') => {
      if (!resourceId) throw new Error('Select a study resource first.');
      if (!activityPreferencesRef.current.enabled || !appSessionRef.current) {
        throw new Error('Enable activity tracking before starting a study session.');
      }
      if (!visibleRef.current) {
        throw new Error('Return to the StudyMate tab before starting a study session.');
      }
      if (startPromiseRef.current) {
        throw new Error('A study session is already starting.');
      }
      if (studySessionRef.current && !studySessionRef.current.endedAt) {
        throw new Error('Finish or resume your existing study session first.');
      }

      const operation = (async () => {
        const now = Date.now();
        const timestamp = new Date(now).toISOString();
        const session = await saveStudySessionRecord({
          resourceId,
          resourceTitle,
          appSessionId: appSessionRef.current.id,
          startedAt: timestamp,
          endedAt: null,
          lastSeenAt: timestamp,
          lastActivityAt: timestamp,
          activeDurationSeconds: 0,
          activeIntervals: [{ startedAt: timestamp, endedAt: null }],
          status: 'active',
          pauseReason: '',
        });
        lastStudyTickRef.current = now;
        publishStudySession(session);
        await recordActivityEvent('study-started', {
          appSessionId: session.appSessionId,
          studySessionId: session.id,
          resourceId,
          metadata: resourceTitle ? { resourceTitle } : {},
          timestamp,
        });
        return session;
      })();

      startPromiseRef.current = operation;
      try {
        return await operation;
      } finally {
        if (startPromiseRef.current === operation) startPromiseRef.current = null;
      }
    },
    [publishStudySession, recordActivityEvent],
  );

  const pauseStudySession = useCallback(async () => {
    await flushActivity();
    const existing = studySessionRef.current;
    if (!existing || existing.status !== 'active') return existing;

    const timestamp = new Date().toISOString();
    const paused = await saveStudySessionRecord({
      ...existing,
      status: 'paused',
      pauseReason: 'manual',
      lastSeenAt: timestamp,
      activeIntervals: closeLastInterval(existing.activeIntervals, timestamp),
    });
    lastStudyTickRef.current = Date.now();
    publishStudySession(paused);
    await recordActivityEvent('study-paused', {
      appSessionId: paused.appSessionId,
      studySessionId: paused.id,
      resourceId: paused.resourceId,
      metadata: { reason: 'manual' },
      timestamp,
    });
    return paused;
  }, [flushActivity, publishStudySession, recordActivityEvent]);

  const finishStudySession = useCallback(async () => {
    await flushActivity();
    const existing = studySessionRef.current;
    if (!existing || existing.endedAt) return existing;

    const timestamp = new Date().toISOString();
    const finished = await saveStudySessionRecord({
      ...existing,
      status: 'completed',
      pauseReason: '',
      endedAt: timestamp,
      lastSeenAt: timestamp,
      activeIntervals:
        existing.status === 'active'
          ? closeLastInterval(existing.activeIntervals, timestamp)
          : existing.activeIntervals,
    });
    studySessionRef.current = null;
    lastActivityAtRef.current = null;
    setActiveStudySession(null);
    setStudySessions((prev) => replaceById(prev, finished, 'startedAt'));
    lastStudyTickRef.current = Date.now();
    await recordActivityEvent('study-ended', {
      appSessionId: finished.appSessionId,
      studySessionId: finished.id,
      resourceId: finished.resourceId,
      metadata: finished.resourceTitle ? { resourceTitle: finished.resourceTitle } : {},
      timestamp,
    });
    return finished;
  }, [flushActivity, recordActivityEvent]);

  const closeAppSession = useCallback(
    (reason = 'app-closed') => {
      if (closePromiseRef.current) return closePromiseRef.current;
      const original = appSessionRef.current;
      if (!original) return Promise.resolve(null);

      const closePromise = (async () => {
        const closeAt = Date.now();
        await flushActivity(closeAt);

        const studySession = studySessionRef.current;
        if (
          studySession?.status === 'active' &&
          (!studySession.appSessionId || studySession.appSessionId === original.id)
        ) {
          const timestamp = new Date(closeAt).toISOString();
          const paused = await saveStudySessionRecord({
            ...studySession,
            status: 'paused',
            pauseReason: reason,
            lastSeenAt: timestamp,
            activeIntervals: closeLastInterval(studySession.activeIntervals, timestamp),
          });
          publishStudySession(paused);
          await recordActivityEvent('study-paused', {
            appSessionId: original.id,
            studySessionId: paused.id,
            resourceId: paused.resourceId,
            metadata: { reason },
            timestamp,
          });
        }

        const current =
          appSessionRef.current?.id === original.id ? appSessionRef.current : original;
        const timestamp = new Date(closeAt).toISOString();
        const ended = await saveAppSessionRecord({
          ...current,
          endedAt: timestamp,
          lastSeenAt: timestamp,
          status: 'ended',
          presenceIntervals: closeLastInterval(current.presenceIntervals, timestamp),
        });
        setAppSessions((prev) => replaceById(prev, ended, 'startedAt'));
        if (appSessionRef.current?.id === original.id) {
          appSessionRef.current = null;
          setCurrentAppSession(null);
          lastPresenceCheckpointRef.current = null;
        }
        await recordActivityEvent('app-session-ended', {
          appSessionId: ended.id,
          metadata: { reason },
          timestamp,
        });
        return ended;
      })();

      closePromiseRef.current = closePromise;
      closePromise.then(
        () => {
          if (closePromiseRef.current === closePromise) closePromiseRef.current = null;
        },
        () => {
          if (closePromiseRef.current === closePromise) closePromiseRef.current = null;
        },
      );
      return closePromise;
    },
    [flushActivity, publishStudySession, recordActivityEvent],
  );

  useEffect(() => {
    let cancelled = false;
    let recoveryChannel = null;

    async function loadAndRecover() {
      try {
        const recoveryRequestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const activeAppSessionIds = new Set();
        if (typeof BroadcastChannel !== 'undefined') {
          recoveryChannel = new BroadcastChannel(ACTIVITY_RECOVERY_CHANNEL);
          recoveryChannel.onmessage = ({ data }) => {
            if (data?.type === 'probe') {
              const current = appSessionRef.current;
              if (current && !current.endedAt) {
                recoveryChannel.postMessage({
                  type: 'active-session',
                  requestId: data.requestId,
                  appSessionId: current.id,
                });
              }
            } else if (
              data?.type === 'active-session' &&
              data.requestId === recoveryRequestId &&
              data.appSessionId
            ) {
              activeAppSessionIds.add(data.appSessionId);
            }
          };
          recoveryChannel.postMessage({ type: 'probe', requestId: recoveryRequestId });
        }

        const [savedAppSessions, savedStudySessions, savedEvents] = await Promise.all([
          getAllAppSessions(),
          getAllStudySessions(),
          getAllActivityEvents(),
        ]);
        if (recoveryChannel) {
          await new Promise((resolve) => window.setTimeout(resolve, 200));
        }
        if (cancelled) return;

        const now = new Date().toISOString();
        const recoveredEvents = [];
        const recoveredAppSessions = [];

        for (const session of savedAppSessions) {
          if (session.endedAt || activeAppSessionIds.has(session.id)) continue;
          const endedAt = session.lastSeenAt || session.startedAt;
          const presenceIntervals = closeLastInterval(session.presenceIntervals, endedAt);
          const recovered = await saveAppSessionRecord({
            ...session,
            endedAt,
            status: 'recovered',
            presenceIntervals,
            presenceDurationSeconds: sumIntervalSeconds(presenceIntervals),
          });
          recoveredAppSessions.push(recovered);
          recoveredEvents.push(
            await saveActivityEventRecord({
              appSessionId: session.id,
              eventType: 'app-session-recovered',
              timestamp: now,
              metadata: { reconciledEndAt: endedAt },
            }),
          );
        }

        const recoveredStudySessions = [];
        for (const session of savedStudySessions) {
          if (session.endedAt || session.status !== 'active') continue;
          if (activeAppSessionIds.has(session.appSessionId)) continue;
          const lastSeenAt = session.lastSeenAt || session.startedAt;
          const lastSeenMs = Date.parse(lastSeenAt);
          const lastActivityMs = Date.parse(session.lastActivityAt || session.startedAt);
          const startedMs = Date.parse(session.startedAt);
          const safeLastSeenMs = Number.isFinite(lastSeenMs)
            ? lastSeenMs
            : Number.isFinite(startedMs)
              ? startedMs
              : Date.now();
          const safeStartedMs = Number.isFinite(startedMs) ? startedMs : safeLastSeenMs;
          const inactivityDeadline =
            (Number.isFinite(lastActivityMs) ? lastActivityMs : safeLastSeenMs) +
            activityPreferencesRef.current.inactivityThresholdSeconds * 1000;
          const reconciledEnd = new Date(
            Math.max(safeStartedMs, Math.min(safeLastSeenMs, inactivityDeadline)),
          ).toISOString();
          const activeIntervals = closeLastInterval(session.activeIntervals, reconciledEnd);
          const recovered = await saveStudySessionRecord({
            ...session,
            status: 'paused',
            pauseReason: 'recovered',
            lastSeenAt,
            activeIntervals,
            activeDurationSeconds: sumIntervalSeconds(activeIntervals),
          });
          recoveredStudySessions.push(recovered);
          recoveredEvents.push(
            await saveActivityEventRecord({
              appSessionId: session.appSessionId,
              studySessionId: session.id,
              resourceId: session.resourceId,
              eventType: 'study-session-recovered',
              timestamp: now,
              metadata: { reconciledAt: reconciledEnd },
            }),
          );
        }

        if (cancelled) return;
        const nextAppSessions = sortNewestFirst(
          [
            ...recoveredAppSessions,
            ...savedAppSessions.filter(
              (item) => item.endedAt || activeAppSessionIds.has(item.id),
            ),
          ],
          'startedAt',
        );
        const nextStudySessions = sortNewestFirst(
          [
            ...recoveredStudySessions,
            ...savedStudySessions.filter(
              (item) =>
                item.endedAt ||
                item.status !== 'active' ||
                activeAppSessionIds.has(item.appSessionId),
            ),
          ],
          'startedAt',
        );
        const resumable =
          nextStudySessions.find(
            (item) => !item.endedAt && item.status === 'paused',
          ) || null;

        setAppSessions(nextAppSessions);
        setStudySessions(nextStudySessions);
        setActivityEvents(
          sortNewestFirst([...recoveredEvents, ...savedEvents], 'timestamp').slice(
            0,
            MAX_ACTIVITY_EVENTS,
          ),
        );
        studySessionRef.current = resumable;
        lastActivityAtRef.current = resumable?.lastActivityAt || null;
        setActiveStudySession(resumable);
        setActivityStorageReady(true);
      } catch (err) {
        setActivityError(err.message || 'Could not load activity history.');
      } finally {
        if (!cancelled) setActivityLoading(false);
      }
    }

    loadAndRecover();
    return () => {
      cancelled = true;
      recoveryChannel?.close();
    };
  }, []);

  useEffect(() => {
    if (activityLoading || !activityStorageReady || !activityPreferences.enabled) {
      return undefined;
    }

    let cancelled = false;
    let intervalId = null;
    const listeners = [];

    const reportError = (err) => {
      setActivityError(err.message || 'Activity tracking could not be saved.');
    };

    const startTracking = async () => {
      if (closePromiseRef.current) await closePromiseRef.current;
      if (cancelled) return;

      const now = Date.now();
      const timestamp = new Date(now).toISOString();
      const visible = document.visibilityState === 'visible';
      visibleRef.current = visible;
      const appSession = await saveAppSessionRecord({
        startedAt: timestamp,
        endedAt: null,
        lastSeenAt: timestamp,
        presenceDurationSeconds: 0,
        presenceIntervals: visible ? [{ startedAt: timestamp, endedAt: null }] : [],
        status: 'active',
      });

      if (cancelled) {
        await saveAppSessionRecord({
          ...appSession,
          endedAt: timestamp,
          status: 'ended',
          presenceIntervals: closeLastInterval(appSession.presenceIntervals, timestamp),
        });
        return;
      }

      publishAppSession(appSession);
      lastPresenceCheckpointRef.current = visible ? now : null;
      lastStudyTickRef.current = now;

      const onInteraction = () => {
        if (!activityPreferencesRef.current.enabled || !visibleRef.current) return;
        const current = studySessionRef.current;
        if (!current) return;

        if (current.status === 'active') {
          const now = Date.now();
          const priorInterval = calculateActiveInterval(
            {
              ...current,
              lastActivityAt: lastActivityAtRef.current || current.lastActivityAt,
            },
            {
              lastTickAt: lastStudyTickRef.current,
              now,
              isVisible: true,
              inactivityThresholdSeconds:
                activityPreferencesRef.current.inactivityThresholdSeconds,
            },
          );

          if (priorInterval.pauseReason === 'inactive') {
            if (checkingInteractionRef.current) return;
            checkingInteractionRef.current = true;
            flushActivity(now)
              .then(() => flushActivity(now))
              .then(() => {
                const updated = studySessionRef.current;
                if (
                  updated?.status === 'paused' &&
                  ['hidden', 'inactive'].includes(updated.pauseReason)
                ) {
                  return resumeStudySession({ automatic: true });
                }
                return undefined;
              })
              .catch(reportError)
              .finally(() => {
                checkingInteractionRef.current = false;
              });
            return;
          }

          const timestampAt = new Date(now).toISOString();
          lastActivityAtRef.current = timestampAt;
          const updated = { ...current, lastActivityAt: timestampAt };
          studySessionRef.current = updated;
          setActiveStudySession(updated);
          setStudySessions((prev) => replaceById(prev, updated, 'startedAt'));
          return;
        }

        if (
          current.status === 'paused' &&
          ['hidden', 'inactive'].includes(current.pauseReason)
        ) {
          resumeStudySession({ automatic: true }).catch(reportError);
        }
      };

      const handleVisibilityChange = async () => {
        const nowVisible = document.visibilityState === 'visible';
        const nowAt = Date.now();
        const timestampAt = new Date(nowAt).toISOString();

        if (!nowVisible) {
          await flushActivity(nowAt);
          visibleRef.current = false;
          lastPresenceCheckpointRef.current = null;

          const currentApp = appSessionRef.current;
          if (currentApp) {
            publishAppSession(
              await saveAppSessionRecord({
                ...currentApp,
                lastSeenAt: timestampAt,
                presenceIntervals: closeLastInterval(
                  currentApp.presenceIntervals,
                  timestampAt,
                ),
              }),
            );
          }

          const currentStudy = studySessionRef.current;
          if (currentStudy?.status === 'active') {
            const paused = await saveStudySessionRecord({
              ...currentStudy,
              status: 'paused',
              pauseReason: 'hidden',
              lastSeenAt: timestampAt,
              activeIntervals: closeLastInterval(
                currentStudy.activeIntervals,
                timestampAt,
              ),
            });
            lastStudyTickRef.current = nowAt;
            publishStudySession(paused);
            await recordActivityEvent('study-paused', {
              appSessionId: paused.appSessionId,
              studySessionId: paused.id,
              resourceId: paused.resourceId,
              metadata: { reason: 'hidden' },
              timestamp: timestampAt,
            });
          }
          await recordActivityEvent('page-hidden', { timestamp: timestampAt });
          return;
        }

        visibleRef.current = true;
        lastPresenceCheckpointRef.current = nowAt;
        const currentApp = appSessionRef.current;
        if (currentApp) {
          const intervals = currentApp.presenceIntervals || [];
          const lastInterval = intervals[intervals.length - 1];
          const presenceIntervals =
            lastInterval && !lastInterval.endedAt
              ? intervals
              : [...intervals, { startedAt: timestampAt, endedAt: null }];
          publishAppSession(
            await saveAppSessionRecord({
              ...currentApp,
              lastSeenAt: timestampAt,
              presenceIntervals,
            }),
          );
        }
        await recordActivityEvent('page-visible', { timestamp: timestampAt });
      };

      const onVisibilityChange = () => {
        handleVisibilityChange().catch(reportError);
      };

      const onPageHide = () => {
        closeAppSession('app-closed').catch(reportError);
      };

      for (const eventName of ['pointerdown', 'keydown', 'scroll', 'touchstart', 'input']) {
        document.addEventListener(eventName, onInteraction, { passive: true });
        listeners.push(() => document.removeEventListener(eventName, onInteraction));
      }
      document.addEventListener('visibilitychange', onVisibilityChange);
      listeners.push(() =>
        document.removeEventListener('visibilitychange', onVisibilityChange),
      );
      window.addEventListener('pagehide', onPageHide);
      listeners.push(() => window.removeEventListener('pagehide', onPageHide));

      intervalId = window.setInterval(() => {
        flushActivity().catch(reportError);
      }, CHECKPOINT_INTERVAL_MS);
      recordActivityEvent('app-session-started', {
        appSessionId: appSession.id,
        timestamp,
      }).catch(reportError);
    };

    const startTimer = window.setTimeout(() => {
      startTracking().catch(reportError);
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      if (intervalId !== null) window.clearInterval(intervalId);
      for (const removeListener of listeners) removeListener();
      closeAppSession(
        activityPreferencesRef.current.enabled ? 'app-closed' : 'tracking-disabled',
      ).catch((err) => {
        setActivityError(err.message || 'Could not close the activity session.');
      });
    };
  }, [
    activityLoading,
    activityStorageReady,
    activityPreferences.enabled,
    closeAppSession,
    flushActivity,
    publishAppSession,
    publishStudySession,
    recordActivityEvent,
    resumeStudySession,
  ]);

  useEffect(() => {
    const match = location.pathname.match(/^\/library\/([^/]+)$/);
    if (!match) {
      lastResourcePathRef.current = '';
      return;
    }
    if (!currentAppSession?.id || !activityPreferences.enabled) return;
    if (lastResourcePathRef.current === location.pathname) return;

    lastResourcePathRef.current = location.pathname;
    recordActivityEvent('resource-opened', { resourceId: match[1] }).catch((err) => {
      setActivityError(err.message || 'Could not record the opened resource.');
    });
  }, [
    location.pathname,
    currentAppSession?.id,
    activityPreferences.enabled,
    recordActivityEvent,
  ]);

  return {
    appSessions,
    studySessions,
    activityEvents,
    currentAppSession,
    activeStudySession,
    activityPreferences,
    activityLoading,
    activityError,
    updateActivityPreferences,
    startStudySession,
    pauseStudySession,
    resumeStudySession,
    finishStudySession,
  };
}
