import { useCallback, useEffect, useState } from 'react';
import { AppContext } from './appContext.js';
import {
  deleteNotificationRecord,
  deleteReadingLogRecord,
  deleteResourceRecord,
  deleteScheduleRecord,
  deleteTaskRecord,
  getAllNotifications,
  getAllReadingLogs,
  getAllResources,
  getAllSchedules,
  getAllTasks,
  getFileBlob,
  saveNotificationRecord,
  saveReadingLogRecord,
  saveResourceRecord,
  saveScheduleRecord,
  saveTaskRecord,
} from '../services/storage.js';
import {
  evaluateNewReminders,
  showBrowserNotification,
} from '../services/reminderService.js';
import { useActivityTracker } from '../hooks/useActivityTracker.js';

const LEGACY_STAGED_KEY = 'studymate_staged_books_v1';

function readLegacyStaged() {
  try {
    const raw = window.localStorage.getItem(LEGACY_STAGED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function AppProvider({ children }) {
  const activityTracker = useActivityTracker();
  const [resources, setResources] = useState([]);
  const [readingLogs, setReadingLogs] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [isLibraryLoading, setIsLibraryLoading] = useState(true);
  const [libraryError, setLibraryError] = useState('');
  const [legacyStagedBooks, setLegacyStagedBooks] = useState(readLegacyStaged);

  const refreshResources = useCallback(async () => {
    try {
      const [items, logs, scheds, notifs, taskItems] = await Promise.all([
        getAllResources(),
        getAllReadingLogs(),
        getAllSchedules(),
        getAllNotifications(),
        getAllTasks(),
      ]);
      setResources(items);
      setReadingLogs(logs);
      setSchedules(scheds);
      setNotifications(notifs);
      setTasks(taskItems);
      setLibraryError('');
    } catch (err) {
      setLibraryError(err.message || 'Could not load your local library.');
    } finally {
      setIsLibraryLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      getAllResources(),
      getAllReadingLogs(),
      getAllSchedules(),
      getAllNotifications(),
      getAllTasks(),
    ])
      .then(([items, logs, scheds, notifs, taskItems]) => {
        if (cancelled) return;
        setResources(items);
        setReadingLogs(logs);
        setSchedules(scheds);
        setNotifications(notifs);
        setTasks(taskItems);
        setLibraryError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setLibraryError(err.message || 'Could not load your local library.');
      })
      .finally(() => {
        if (!cancelled) setIsLibraryLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Run reminder evaluator cleanly when data loads and every 30s while app is open
  const runReminderCheck = useCallback(async () => {
    const newItems = evaluateNewReminders({
      schedules,
      resources,
      existingNotifications: notifications,
      now: new Date(),
    });
    if (newItems.length === 0) return 0;

    const saved = [];
    for (const item of newItems) {
      const record = await saveNotificationRecord(item);
      saved.push(record);
      showBrowserNotification(record.title, record.message);
    }
    setNotifications((prev) => [...saved, ...prev]);
    return saved.length;
  }, [schedules, resources, notifications]);

  useEffect(() => {
    if (isLibraryLoading) return undefined;

    const initialTimer = window.setTimeout(() => {
      runReminderCheck();
    }, 600);

    const interval = window.setInterval(() => {
      runReminderCheck();
    }, 30000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [isLibraryLoading, runReminderCheck]);

  /* ---------------- Resources ---------------- */

  const addResource = useCallback(async (data, options = {}) => {
    const saved = await saveResourceRecord(data, options);
    setResources((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
    return saved;
  }, []);

  const updateResource = useCallback(async (id, data, options = {}) => {
    const saved = await saveResourceRecord({ ...data, id }, options);
    setResources((prev) =>
      [saved, ...prev.filter((item) => item.id !== saved.id)].sort((a, b) =>
        (b.updatedAt || '').localeCompare(a.updatedAt || ''),
      ),
    );
    return saved;
  }, []);

  const setResourceStatus = useCallback(
    async (id, nextStatus) => {
      const existing = resources.find((item) => item.id === id);
      if (!existing) return null;
      const nextCurrent =
        nextStatus === 'completed' ? existing.totalUnits : existing.currentUnit;
      const saved = await saveResourceRecord({
        ...existing,
        status: nextStatus,
        currentUnit: nextCurrent,
      });
      setResources((prev) =>
        [saved, ...prev.filter((item) => item.id !== saved.id)].sort((a, b) =>
          (b.updatedAt || '').localeCompare(a.updatedAt || ''),
        ),
      );
      return saved;
    },
    [resources],
  );

  const removeResource = useCallback(async (id) => {
    await deleteResourceRecord(id);
    setResources((prev) => prev.filter((item) => item.id !== id));
    setReadingLogs((prev) => prev.filter((log) => log.resourceId !== id));
    setSchedules((prev) => prev.filter((sch) => sch.resourceId !== id));
  }, []);

  /* ---------------- Reading Logs ---------------- */

  const logReadingSession = useCallback(
    async ({ resourceId, date, startUnit, endUnit, durationMinutes, notes }) => {
      const existing = resources.find((item) => item.id === resourceId);
      if (!existing) {
        throw new Error('Selected resource could not be found.');
      }

      const logRecord = await saveReadingLogRecord({
        resourceId,
        date,
        startUnit,
        endUnit,
        durationMinutes,
        notes,
      });

      const clampedEnd = Math.max(0, Math.min(existing.totalUnits, Math.floor(Number(endUnit) || 0)));
      const updatedCurrent = Math.max(existing.currentUnit, clampedEnd);
      const completedNow = updatedCurrent >= existing.totalUnits && existing.status !== 'completed';
      const nextStatus =
        updatedCurrent >= existing.totalUnits ? 'completed' : existing.status === 'completed' ? 'completed' : 'active';

      const updatedResource = await saveResourceRecord({
        ...existing,
        currentUnit: updatedCurrent,
        status: nextStatus,
      });

      setReadingLogs((prev) => [logRecord, ...prev]);
      setResources((prev) =>
        [updatedResource, ...prev.filter((item) => item.id !== updatedResource.id)].sort((a, b) =>
          (b.updatedAt || '').localeCompare(a.updatedAt || ''),
        ),
      );

      if (completedNow) {
        const milestone = await saveNotificationRecord({
          dedupeKey: `milestone:${existing.id}:100`,
          type: 'milestone',
          title: `Milestone reached: ${existing.title}`,
          message: `You finished all ${existing.totalUnits} ${existing.progressUnit}. Great consistency!`,
          resourceId: existing.id,
        });
        setNotifications((prev) => [milestone, ...prev]);
      }

      return { log: logRecord, resource: updatedResource };
    },
    [resources],
  );

  const removeReadingLog = useCallback(async (logId) => {
    await deleteReadingLogRecord(logId);
    setReadingLogs((prev) => prev.filter((log) => log.id !== logId));
  }, []);

  /* ---------------- Schedules ---------------- */

  const addSchedule = useCallback(async (data) => {
    const saved = await saveScheduleRecord(data);
    setSchedules((prev) =>
      [...prev, saved].sort((a, b) => (a.startTime || '').localeCompare(b.startTime || '')),
    );
    return saved;
  }, []);

  const updateSchedule = useCallback(async (id, data) => {
    const saved = await saveScheduleRecord({ ...data, id });
    setSchedules((prev) =>
      [...prev.filter((item) => item.id !== saved.id), saved].sort((a, b) =>
        (a.startTime || '').localeCompare(b.startTime || ''),
      ),
    );
    return saved;
  }, []);

  const toggleScheduleActive = useCallback(
    async (id) => {
      const existing = schedules.find((item) => item.id === id);
      if (!existing) return null;
      const saved = await saveScheduleRecord({ ...existing, active: !existing.active });
      setSchedules((prev) =>
        [...prev.filter((item) => item.id !== saved.id), saved].sort((a, b) =>
          (a.startTime || '').localeCompare(b.startTime || ''),
        ),
      );
      return saved;
    },
    [schedules],
  );

  const removeSchedule = useCallback(async (id) => {
    await deleteScheduleRecord(id);
    setSchedules((prev) => prev.filter((item) => item.id !== id));
  }, []);

  /* ---------------- Academic Tasks ---------------- */

  const addTask = useCallback(async (data) => {
    const saved = await saveTaskRecord(data);
    setTasks((prev) => [...prev.filter((item) => item.id !== saved.id), saved]);
    return saved;
  }, []);

  const updateTask = useCallback(async (id, data) => {
    const existing = tasks.find((item) => item.id === id);
    if (!existing) throw new Error('The task could not be found.');
    const saved = await saveTaskRecord({
      ...existing,
      ...data,
      id,
      createdAt: existing.createdAt,
    });
    setTasks((prev) =>
      [...prev.filter((item) => item.id !== saved.id), saved].sort((a, b) =>
        (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31'),
      ),
    );
    return saved;
  }, [tasks]);

  const setTaskCompleted = useCallback(async (id, completed) => {
    const existing = tasks.find((item) => item.id === id);
    if (!existing) throw new Error('The task could not be found.');
    const saved = await saveTaskRecord({
      ...existing,
      completedAt: completed ? new Date().toISOString() : null,
    });
    setTasks((prev) =>
      [...prev.filter((item) => item.id !== saved.id), saved].sort((a, b) =>
        (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31'),
      ),
    );
    return saved;
  }, [tasks]);

  const removeTask = useCallback(async (id) => {
    await deleteTaskRecord(id);
    setTasks((prev) => prev.filter((item) => item.id !== id));
  }, []);

  /* ---------------- Notifications ---------------- */

  const markNotificationRead = useCallback(
    async (id) => {
      const existing = notifications.find((item) => item.id === id);
      if (!existing || existing.readAt) return;
      const updated = await saveNotificationRecord({
        ...existing,
        readAt: new Date().toISOString(),
      });
      setNotifications((prev) => prev.map((item) => (item.id === id ? updated : item)));
    },
    [notifications],
  );

  const markAllNotificationsRead = useCallback(async () => {
    const now = new Date().toISOString();
    const updatedList = [];
    for (const item of notifications) {
      if (!item.readAt && !item.dismissed) {
        updatedList.push(await saveNotificationRecord({ ...item, readAt: now }));
      } else {
        updatedList.push(item);
      }
    }
    setNotifications(updatedList);
  }, [notifications]);

  const dismissNotification = useCallback(
    async (id) => {
      const existing = notifications.find((item) => item.id === id);
      if (!existing) return;
      const updated = await saveNotificationRecord({
        ...existing,
        dismissed: true,
        readAt: existing.readAt || new Date().toISOString(),
      });
      setNotifications((prev) => prev.map((item) => (item.id === id ? updated : item)));
    },
    [notifications],
  );

  const removeNotification = useCallback(async (id) => {
    await deleteNotificationRecord(id);
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  /* ---------------- Files & Legacy Migration ---------------- */

  const getResourceFile = useCallback(async (fileBlobRef) => {
    return getFileBlob(fileBlobRef);
  }, []);

  const importLegacyStaged = useCallback(async () => {
    if (legacyStagedBooks.length === 0) return;
    const existingIds = new Set(resources.map((item) => item.externalId).filter(Boolean));
    for (const book of legacyStagedBooks) {
      const externalId = `openlibrary:${book.id}`;
      if (existingIds.has(externalId)) continue;
      await saveResourceRecord({
        title: book.title || 'Untitled Book',
        author: book.authorLabel || '',
        subject: 'General Studies',
        type: 'Book',
        progressUnit: 'pages',
        totalUnits: book.totalPages || 100,
        currentUnit: 0,
        status: 'active',
        coverUrl: book.coverUrl || null,
        externalId,
      });
    }
    try {
      window.localStorage.removeItem(LEGACY_STAGED_KEY);
    } catch {
      // Ignore storage errors.
    }
    setLegacyStagedBooks([]);
    await refreshResources();
  }, [legacyStagedBooks, resources, refreshResources]);

  const dismissLegacyStaged = useCallback(() => {
    try {
      window.localStorage.removeItem(LEGACY_STAGED_KEY);
    } catch {
      // Ignore storage errors.
    }
    setLegacyStagedBooks([]);
  }, []);

  return (
    <AppContext.Provider
      value={{
        ...activityTracker,
        resources,
        readingLogs,
        schedules,
        tasks,
        notifications,
        isLibraryLoading,
        libraryError,
        refreshResources,
        addResource,
        updateResource,
        setResourceStatus,
        removeResource,
        logReadingSession,
        removeReadingLog,
        addSchedule,
        updateSchedule,
        toggleScheduleActive,
        removeSchedule,
        addTask,
        updateTask,
        setTaskCompleted,
        removeTask,
        runReminderCheck,
        markNotificationRead,
        markAllNotificationsRead,
        dismissNotification,
        removeNotification,
        getResourceFile,
        legacyStagedBooks,
        importLegacyStaged,
        dismissLegacyStaged,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
