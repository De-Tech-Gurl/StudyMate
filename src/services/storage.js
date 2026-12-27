// Lightweight, zero-dependency IndexedDB layer for StudyMate.
// Keeps structured study records and binary file blobs out of localStorage.
import { supabase } from '../lib/supabase.js';

const DB_NAME = 'studymate_db';
const DB_VERSION = 7;
const STUDY_DATA_STORES = [
  'resources',
  'readingLogs',
  'schedules',
  'notifications',
  'appSessions',
  'studySessions',
  'activityEvents',
  'tasks',
];

export const STORES = {
  RESOURCES: 'resources',
  FILES: 'files',
  READING_LOGS: 'readingLogs',
  SCHEDULES: 'schedules',
  NOTIFICATIONS: 'notifications',
  APP_SESSIONS: 'appSessions',
  STUDY_SESSIONS: 'studySessions',
  ACTIVITY_EVENTS: 'activityEvents',
  TASKS: 'tasks',
  SYNC_QUEUE: 'syncQueue',
  SYNC_STATE: 'syncState',
};

let activeAccountId = null;
const dbPromises = new Map();

export function setStorageAccountId(accountId) {
  activeAccountId = accountId || null;
}

function openDatabase(databaseName = activeAccountId ? `${DB_NAME}_${activeAccountId}` : DB_NAME) {
  if (dbPromises.has(databaseName)) return dbPromises.get(databaseName);

  const dbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = window.indexedDB.open(databaseName, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(STORES.RESOURCES)) {
        const resourcesStore = db.createObjectStore(STORES.RESOURCES, { keyPath: 'id' });
        resourcesStore.createIndex('status', 'status', { unique: false });
        resourcesStore.createIndex('subject', 'subject', { unique: false });
        resourcesStore.createIndex('updatedAt', 'updatedAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.FILES)) {
        db.createObjectStore(STORES.FILES, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORES.READING_LOGS)) {
        const logsStore = db.createObjectStore(STORES.READING_LOGS, { keyPath: 'id' });
        logsStore.createIndex('resourceId', 'resourceId', { unique: false });
        logsStore.createIndex('date', 'date', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.SCHEDULES)) {
        const schedStore = db.createObjectStore(STORES.SCHEDULES, { keyPath: 'id' });
        schedStore.createIndex('resourceId', 'resourceId', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.NOTIFICATIONS)) {
        const notifStore = db.createObjectStore(STORES.NOTIFICATIONS, { keyPath: 'id' });
        notifStore.createIndex('dedupeKey', 'dedupeKey', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.APP_SESSIONS)) {
        const appSessionsStore = db.createObjectStore(STORES.APP_SESSIONS, { keyPath: 'id' });
        appSessionsStore.createIndex('startedAt', 'startedAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.STUDY_SESSIONS)) {
        const studySessionsStore = db.createObjectStore(STORES.STUDY_SESSIONS, { keyPath: 'id' });
        studySessionsStore.createIndex('resourceId', 'resourceId', { unique: false });
        studySessionsStore.createIndex('startedAt', 'startedAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.ACTIVITY_EVENTS)) {
        const activityEventsStore = db.createObjectStore(STORES.ACTIVITY_EVENTS, { keyPath: 'id' });
        activityEventsStore.createIndex('appSessionId', 'appSessionId', { unique: false });
        activityEventsStore.createIndex('studySessionId', 'studySessionId', { unique: false });
        activityEventsStore.createIndex('timestamp', 'timestamp', { unique: false });
        activityEventsStore.createIndex('eventType', 'eventType', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.TASKS)) {
        const tasksStore = db.createObjectStore(STORES.TASKS, { keyPath: 'id' });
        tasksStore.createIndex('dueDate', 'dueDate', { unique: false });
        tasksStore.createIndex('completedAt', 'completedAt', { unique: false });
        tasksStore.createIndex('updatedAt', 'updatedAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.SYNC_QUEUE)) {
        db.createObjectStore(STORES.SYNC_QUEUE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.SYNC_STATE)) {
        db.createObjectStore(STORES.SYNC_STATE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromises.delete(databaseName);
      };
      resolve(db);
    };
    request.onerror = () => {
      dbPromises.delete(databaseName);
      reject(request.error || new Error('Failed to open local StudyMate database.'));
    };
  });

  dbPromises.set(databaseName, dbPromise);
  return dbPromise;
}

function runRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Database operation failed.'));
  });
}

function createId(prefix = 'res') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function decodeFileName(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return 'attachment';
  }
}

async function queueCloudChange(collection, recordId, payload = null) {
  if (!activeAccountId) return;

  const db = await openDatabase();
  const change = {
    id: `${collection}:${recordId}`,
    userId: activeAccountId,
    collection,
    recordId,
    operation: payload ? 'upsert' : 'delete',
    payload,
    updatedAt: new Date().toISOString(),
  };
  const tx = db.transaction(STORES.SYNC_QUEUE, 'readwrite');
  await runRequest(tx.objectStore(STORES.SYNC_QUEUE).put(change));
  window.dispatchEvent(new Event('studymate:sync-queued'));
}

async function queueCloudFileChange(path, operation, file = null) {
  if (!activeAccountId) return;

  const db = await openDatabase();
  const change = {
    id: `files:${path}`,
    userId: activeAccountId,
    collection: 'files',
    recordId: path,
    operation,
    payload: file
      ? { blob: file, name: file.name, type: file.type, size: file.size }
      : null,
    updatedAt: new Date().toISOString(),
  };
  const tx = db.transaction(STORES.SYNC_QUEUE, 'readwrite');
  await runRequest(tx.objectStore(STORES.SYNC_QUEUE).put(change));
  window.dispatchEvent(new Event('studymate:sync-queued'));
}

export async function getPendingCloudChanges() {
  const db = await openDatabase();
  const tx = db.transaction(STORES.SYNC_QUEUE, 'readonly');
  return runRequest(tx.objectStore(STORES.SYNC_QUEUE).getAll());
}

export async function getSyncState(id) {
  const db = await openDatabase();
  const tx = db.transaction(STORES.SYNC_STATE, 'readonly');
  const entry = await runRequest(tx.objectStore(STORES.SYNC_STATE).get(id));
  return entry?.value ?? null;
}

export async function setSyncState(id, value) {
  const db = await openDatabase();
  const tx = db.transaction(STORES.SYNC_STATE, 'readwrite');
  await runRequest(tx.objectStore(STORES.SYNC_STATE).put({ id, value }));
}

export async function removePendingCloudChanges(ids) {
  if (ids.length === 0) return;
  const db = await openDatabase();
  const tx = db.transaction(STORES.SYNC_QUEUE, 'readwrite');
  const store = tx.objectStore(STORES.SYNC_QUEUE);
  for (const id of ids) store.delete(id);
  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Could not clear synced changes.'));
  });
}

export async function getStudyDataSnapshot(databaseName) {
  const db = await openDatabase(databaseName);
  const stores = [...STUDY_DATA_STORES, STORES.FILES];
  const tx = db.transaction(stores, 'readonly');
  const entries = await Promise.all(
    stores.map(async (storeName) => [
      storeName,
      await runRequest(tx.objectStore(storeName).getAll()),
    ]),
  );
  return Object.fromEntries(entries);
}

export async function getLegacyStudyDataSnapshot() {
  return getStudyDataSnapshot(DB_NAME);
}

export async function saveAccountRecord(collection, record) {
  if (!STUDY_DATA_STORES.includes(collection)) {
    throw new Error(`Unsupported StudyMate data collection: ${collection}`);
  }
  if (!record?.id) throw new Error('A record ID is required for cloud sync.');

  const db = await openDatabase();
  const tx = db.transaction(collection, 'readwrite');
  await runRequest(tx.objectStore(collection).put(record));
  await queueCloudChange(collection, record.id, record);
}

export async function importLegacyStudyData(snapshot, userId) {
  if (!activeAccountId || activeAccountId !== userId) {
    throw new Error('Sign in to the account that will receive this local data.');
  }

  const fileRefs = new Map();
  for (const fileRecord of snapshot[STORES.FILES] || []) {
    if (!fileRecord.blob) continue;
    const name = fileRecord.name || 'attachment';
    const file = fileRecord.blob instanceof File
      ? fileRecord.blob
      : new File([fileRecord.blob], name, {
        type: fileRecord.type || 'application/octet-stream',
      });
    const path = `${userId}/import/${encodeURIComponent(fileRecord.id)}/${encodeURIComponent(name)}`;
    const savedFile = await saveFileBlob(file, path);
    fileRefs.set(fileRecord.id, savedFile.fileBlobRef);
  }

  for (const collection of STUDY_DATA_STORES) {
    for (const record of snapshot[collection] || []) {
      let importedRecord = record;
      if (collection === STORES.RESOURCES && record.fileBlobRef) {
        const fileBlobRef = fileRefs.get(record.fileBlobRef);
        if (!fileBlobRef) {
          throw new Error(`Could not find the local file for “${record.title}”.`);
        }
        importedRecord = { ...record, fileBlobRef };
      }
      await saveAccountRecord(collection, importedRecord);
    }
  }
}

export async function replaceAccountStudyData(recordsByCollection) {
  const db = await openDatabase();
  const transactionStores = [...STUDY_DATA_STORES];
  const tx = db.transaction(transactionStores, 'readwrite');

  for (const storeName of transactionStores) {
    const store = tx.objectStore(storeName);
    store.clear();
    const records = recordsByCollection[storeName] || [];
    for (const record of records) store.put(record);
  }

  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Could not refresh local account data.'));
  });
}

/* ---------------- Resources & Files ---------------- */

export async function getAllResources() {
  const db = await openDatabase();
  const tx = db.transaction(STORES.RESOURCES, 'readonly');
  const items = await runRequest(tx.objectStore(STORES.RESOURCES).getAll());
  return (items || []).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export async function getResourceById(id) {
  const db = await openDatabase();
  const tx = db.transaction(STORES.RESOURCES, 'readonly');
  return runRequest(tx.objectStore(STORES.RESOURCES).get(id));
}

export async function saveFileBlob(file, existingId = null) {
  const db = await openDatabase();
  const name = file.name || 'attachment';
  const id = activeAccountId
    ? existingId?.startsWith(`${activeAccountId}/`)
      ? existingId
      : `${activeAccountId}/${createId('file')}/${encodeURIComponent(name)}`
    : existingId || createId('file');
  const record = {
    id,
    name,
    type: file.type || 'application/octet-stream',
    size: file.size || 0,
    blob: file,
    createdAt: new Date().toISOString(),
  };

  const tx = db.transaction(STORES.FILES, 'readwrite');
  await runRequest(tx.objectStore(STORES.FILES).put(record));
  await queueCloudFileChange(id, 'upsert', file);

  return {
    fileBlobRef: id,
    fileName: record.name,
    fileType: record.type,
    fileSize: record.size,
  };
}

export async function getFileBlob(fileBlobRef) {
  if (!fileBlobRef) return null;
  const db = await openDatabase();
  const tx = db.transaction(STORES.FILES, 'readonly');
  const cached = await runRequest(tx.objectStore(STORES.FILES).get(fileBlobRef));
  if (cached || !activeAccountId || !fileBlobRef.startsWith(`${activeAccountId}/`)) {
    return cached;
  }

  const { data, error } = await supabase.storage
    .from('studymate-files')
    .download(fileBlobRef);
  if (error) throw new Error(`Could not download this file from your account: ${error.message}`);

  const encodedName = fileBlobRef.split('/').pop() || 'attachment';
  const name = decodeFileName(encodedName);
  const file = new File([data], name, { type: data.type || 'application/octet-stream' });
  const record = {
    id: fileBlobRef,
    name,
    type: file.type,
    size: file.size,
    blob: file,
    createdAt: new Date().toISOString(),
  };
  const cacheDb = await openDatabase();
  const cacheTx = cacheDb.transaction(STORES.FILES, 'readwrite');
  await runRequest(cacheTx.objectStore(STORES.FILES).put(record));
  return record;
}

export async function deleteFileBlob(fileBlobRef) {
  if (!fileBlobRef) return;
  const db = await openDatabase();
  const tx = db.transaction(STORES.FILES, 'readwrite');
  await runRequest(tx.objectStore(STORES.FILES).delete(fileBlobRef));
  if (activeAccountId && fileBlobRef.startsWith(`${activeAccountId}/`)) {
    await queueCloudFileChange(fileBlobRef, 'delete');
  }
}

export async function saveResourceRecord(resourceData, { file = null, removeFile = false } = {}) {
  const db = await openDatabase();
  const now = new Date().toISOString();
  const id = resourceData.id || createId('res');

  const existing = resourceData.id ? await getResourceById(resourceData.id) : null;
  let fileMeta = {
    fileBlobRef: existing?.fileBlobRef ?? resourceData.fileBlobRef ?? null,
    fileName: existing?.fileName || resourceData.fileName || '',
    fileType: existing?.fileType || resourceData.fileType || '',
    fileSize: existing?.fileSize || resourceData.fileSize || 0,
  };

  if (removeFile && existing?.fileBlobRef) {
    await deleteFileBlob(existing.fileBlobRef);
    fileMeta = { fileBlobRef: null, fileName: '', fileType: '', fileSize: 0 };
  }

  if (file) {
    if (existing?.fileBlobRef) {
      await deleteFileBlob(existing.fileBlobRef);
    }
    fileMeta = await saveFileBlob(file);
  }

  const totalUnits = Math.max(1, Math.floor(Number(resourceData.totalUnits) || 1));
  const currentUnit = Math.max(0, Math.min(totalUnits, Math.floor(Number(resourceData.currentUnit) || 0)));

  let status = resourceData.status || existing?.status || 'active';
  if (currentUnit >= totalUnits && status === 'active') {
    status = 'completed';
  }

  const record = {
    id,
    title: resourceData.title.trim(),
    author: (resourceData.author || '').trim(),
    subject: (resourceData.subject || '').trim(),
    type: resourceData.type || 'Book',
    progressUnit: resourceData.progressUnit || 'pages',
    totalUnits,
    currentUnit,
    status,
    targetDate: resourceData.targetDate || '',
    description: (resourceData.description || '').trim(),
    coverUrl: resourceData.coverUrl ?? existing?.coverUrl ?? null,
    sourceUrl: resourceData.sourceUrl ?? existing?.sourceUrl ?? null,
    externalId: resourceData.externalId ?? existing?.externalId ?? null,
    isbns: Array.isArray(resourceData.isbns)
      ? resourceData.isbns
      : existing?.isbns || [],
    ...fileMeta,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };

  const tx = db.transaction(STORES.RESOURCES, 'readwrite');
  await runRequest(tx.objectStore(STORES.RESOURCES).put(record));
  await queueCloudChange(STORES.RESOURCES, record.id, record);
  return record;
}

export async function deleteResourceRecord(id) {
  const existing = await getResourceById(id);
  if (existing?.fileBlobRef) {
    await deleteFileBlob(existing.fileBlobRef);
  }

  const [allLogs, allSchedules] = await Promise.all([
    getAllReadingLogs(),
    getAllSchedules(),
  ]);
  const orphanLogIds = allLogs.filter((log) => log.resourceId === id).map((log) => log.id);
  const orphanSchedIds = allSchedules.filter((s) => s.resourceId === id).map((s) => s.id);

  const db = await openDatabase();
  const tx = db.transaction([STORES.RESOURCES, STORES.READING_LOGS, STORES.SCHEDULES], 'readwrite');
  tx.objectStore(STORES.RESOURCES).delete(id);
  const logStore = tx.objectStore(STORES.READING_LOGS);
  for (const logId of orphanLogIds) logStore.delete(logId);
  const schedStore = tx.objectStore(STORES.SCHEDULES);
  for (const schedId of orphanSchedIds) schedStore.delete(schedId);

  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to delete resource.'));
  });

  await Promise.all([
    queueCloudChange(STORES.RESOURCES, id),
    ...orphanLogIds.map((logId) => queueCloudChange(STORES.READING_LOGS, logId)),
    ...orphanSchedIds.map((scheduleId) => queueCloudChange(STORES.SCHEDULES, scheduleId)),
  ]);
}

/* ---------------- Reading Logs ---------------- */

export async function getAllReadingLogs() {
  const db = await openDatabase();
  const tx = db.transaction(STORES.READING_LOGS, 'readonly');
  const items = await runRequest(tx.objectStore(STORES.READING_LOGS).getAll());
  return (items || []).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function saveReadingLogRecord(logData) {
  const db = await openDatabase();
  const now = new Date().toISOString();
  const startUnit = Math.max(0, Math.floor(Number(logData.startUnit) || 0));
  const endUnit = Math.max(startUnit, Math.floor(Number(logData.endUnit) || startUnit));
  const unitsCompleted = Math.max(0, endUnit - startUnit);
  const durationMinutes = Math.max(0, Math.floor(Number(logData.durationMinutes) || 0));

  const record = {
    id: logData.id || createId('log'),
    resourceId: logData.resourceId,
    date: logData.date || now.slice(0, 10),
    startUnit,
    endUnit,
    unitsCompleted,
    durationSeconds: durationMinutes * 60,
    durationMinutes,
    notes: (logData.notes || '').trim(),
    createdAt: now,
  };

  const tx = db.transaction(STORES.READING_LOGS, 'readwrite');
  await runRequest(tx.objectStore(STORES.READING_LOGS).put(record));
  await queueCloudChange(STORES.READING_LOGS, record.id, record);
  return record;
}

export async function deleteReadingLogRecord(id) {
  const db = await openDatabase();
  const tx = db.transaction(STORES.READING_LOGS, 'readwrite');
  await runRequest(tx.objectStore(STORES.READING_LOGS).delete(id));
  await queueCloudChange(STORES.READING_LOGS, id);
}

/* ---------------- Study Schedules ---------------- */

export async function getAllSchedules() {
  const db = await openDatabase();
  const tx = db.transaction(STORES.SCHEDULES, 'readonly');
  const items = await runRequest(tx.objectStore(STORES.SCHEDULES).getAll());
  return (items || []).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
}

export async function saveScheduleRecord(scheduleData) {
  const db = await openDatabase();
  const now = new Date().toISOString();
  const id = scheduleData.id || createId('sch');

  const record = {
    id,
    resourceId: scheduleData.resourceId,
    title: (scheduleData.title || '').trim(),
    weekdays: Array.isArray(scheduleData.weekdays) ? scheduleData.weekdays : [],
    startTime: scheduleData.startTime || '19:00',
    endTime: scheduleData.endTime || '20:00',
    targetUnits: Math.max(1, Math.floor(Number(scheduleData.targetUnits) || 10)),
    reminderMinutesBefore: Math.max(0, Math.floor(Number(scheduleData.reminderMinutesBefore ?? 10))),
    completionDate: scheduleData.completionDate || '',
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    active: scheduleData.active !== undefined ? Boolean(scheduleData.active) : true,
    createdAt: scheduleData.createdAt || now,
    updatedAt: now,
  };

  const tx = db.transaction(STORES.SCHEDULES, 'readwrite');
  await runRequest(tx.objectStore(STORES.SCHEDULES).put(record));
  await queueCloudChange(STORES.SCHEDULES, record.id, record);
  return record;
}

export async function deleteScheduleRecord(id) {
  const db = await openDatabase();
  const tx = db.transaction(STORES.SCHEDULES, 'readwrite');
  await runRequest(tx.objectStore(STORES.SCHEDULES).delete(id));
  await queueCloudChange(STORES.SCHEDULES, id);
}

/* ---------------- Notifications / Reminders ---------------- */

export async function getAllNotifications() {
  const db = await openDatabase();
  const tx = db.transaction(STORES.NOTIFICATIONS, 'readonly');
  const items = await runRequest(tx.objectStore(STORES.NOTIFICATIONS).getAll());
  return (items || []).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function saveNotificationRecord(notifData) {
  const db = await openDatabase();
  const now = new Date().toISOString();
  const record = {
    id: notifData.id || createId('ntf'),
    dedupeKey: notifData.dedupeKey || createId('key'),
    title: notifData.title || 'Study Reminder',
    message: notifData.message || '',
    type: notifData.type || 'upcoming', // upcoming | due | overdue | milestone
    resourceId: notifData.resourceId || null,
    scheduleId: notifData.scheduleId || null,
    scheduledAt: notifData.scheduledAt || now,
    deliveredAt: notifData.deliveredAt || now,
    readAt: notifData.readAt || null,
    dismissed: Boolean(notifData.dismissed),
    createdAt: notifData.createdAt || now,
  };

  const tx = db.transaction(STORES.NOTIFICATIONS, 'readwrite');
  await runRequest(tx.objectStore(STORES.NOTIFICATIONS).put(record));
  await queueCloudChange(STORES.NOTIFICATIONS, record.id, record);
  return record;
}

export async function deleteNotificationRecord(id) {
  const db = await openDatabase();
  const tx = db.transaction(STORES.NOTIFICATIONS, 'readwrite');
  await runRequest(tx.objectStore(STORES.NOTIFICATIONS).delete(id));
  await queueCloudChange(STORES.NOTIFICATIONS, id);
}

/* ---------------- Academic Tasks ---------------- */

export async function getAllTasks() {
  const db = await openDatabase();
  const tx = db.transaction(STORES.TASKS, 'readonly');
  const items = await runRequest(tx.objectStore(STORES.TASKS).getAll());
  return (items || []).sort((a, b) => {
    if (!a.dueDate) return b.dueDate ? 1 : (b.createdAt || '').localeCompare(a.createdAt || '');
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate) ||
      (b.updatedAt || '').localeCompare(a.updatedAt || '');
  });
}

export async function saveTaskRecord(taskData) {
  const db = await openDatabase();
  const now = new Date().toISOString();
  const title = (taskData.title || '').trim();
  if (!title) throw new Error('Enter a task title.');

  const record = {
    id: taskData.id || createId('task'),
    title,
    description: (taskData.description || '').trim(),
    category: (taskData.category || 'General').trim() || 'General',
    priority: ['low', 'medium', 'high'].includes(taskData.priority)
      ? taskData.priority
      : 'medium',
    dueDate: taskData.dueDate || '',
    completedAt: taskData.completedAt || null,
    createdAt: taskData.createdAt || now,
    updatedAt: now,
  };

  const tx = db.transaction(STORES.TASKS, 'readwrite');
  await runRequest(tx.objectStore(STORES.TASKS).put(record));
  await queueCloudChange(STORES.TASKS, record.id, record);
  return record;
}

export async function deleteTaskRecord(id) {
  const db = await openDatabase();
  const tx = db.transaction(STORES.TASKS, 'readwrite');
  await runRequest(tx.objectStore(STORES.TASKS).delete(id));
  await queueCloudChange(STORES.TASKS, id);
}

/* ---------------- Activity Tracking ---------------- */

export async function getAllAppSessions() {
  const db = await openDatabase();
  const tx = db.transaction(STORES.APP_SESSIONS, 'readonly');
  const items = await runRequest(tx.objectStore(STORES.APP_SESSIONS).getAll());
  return (items || []).sort((a, b) => (b.startedAt || '').localeCompare(a.startedAt || ''));
}

export async function saveAppSessionRecord(sessionData) {
  const db = await openDatabase();
  const now = new Date().toISOString();
  const record = {
    id: sessionData.id || createId('app'),
    startedAt: sessionData.startedAt || now,
    endedAt: sessionData.endedAt || null,
    lastSeenAt: sessionData.lastSeenAt || now,
    presenceDurationSeconds: Math.max(0, Number(sessionData.presenceDurationSeconds) || 0),
    presenceIntervals: Array.isArray(sessionData.presenceIntervals)
      ? sessionData.presenceIntervals
      : [],
    status: sessionData.status || 'active',
  };

  const tx = db.transaction(STORES.APP_SESSIONS, 'readwrite');
  await runRequest(tx.objectStore(STORES.APP_SESSIONS).put(record));
  await queueCloudChange(STORES.APP_SESSIONS, record.id, record);
  return record;
}

export async function getAllStudySessions() {
  const db = await openDatabase();
  const tx = db.transaction(STORES.STUDY_SESSIONS, 'readonly');
  const items = await runRequest(tx.objectStore(STORES.STUDY_SESSIONS).getAll());
  return (items || []).sort((a, b) => (b.startedAt || '').localeCompare(a.startedAt || ''));
}

export async function saveStudySessionRecord(sessionData) {
  const db = await openDatabase();
  const now = new Date().toISOString();
  const record = {
    id: sessionData.id || createId('study'),
    resourceId: sessionData.resourceId,
    resourceTitle: sessionData.resourceTitle || '',
    appSessionId: sessionData.appSessionId || null,
    startedAt: sessionData.startedAt || now,
    endedAt: sessionData.endedAt || null,
    lastSeenAt: sessionData.lastSeenAt || now,
    lastActivityAt: sessionData.lastActivityAt || sessionData.startedAt || now,
    activeDurationSeconds: Math.max(0, Number(sessionData.activeDurationSeconds) || 0),
    activeIntervals: Array.isArray(sessionData.activeIntervals) ? sessionData.activeIntervals : [],
    status: sessionData.status || 'active',
    pauseReason: sessionData.pauseReason || '',
  };

  const tx = db.transaction(STORES.STUDY_SESSIONS, 'readwrite');
  await runRequest(tx.objectStore(STORES.STUDY_SESSIONS).put(record));
  await queueCloudChange(STORES.STUDY_SESSIONS, record.id, record);
  return record;
}

export async function getAllActivityEvents() {
  const db = await openDatabase();
  const tx = db.transaction(STORES.ACTIVITY_EVENTS, 'readonly');
  const items = await runRequest(tx.objectStore(STORES.ACTIVITY_EVENTS).getAll());
  return (items || []).sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
}

export async function saveActivityEventRecord(eventData) {
  if (!eventData.eventType) throw new Error('An activity event type is required.');

  const db = await openDatabase();
  const record = {
    id: eventData.id || createId('event'),
    appSessionId: eventData.appSessionId || null,
    studySessionId: eventData.studySessionId || null,
    resourceId: eventData.resourceId || null,
    eventType: eventData.eventType,
    timestamp: eventData.timestamp || new Date().toISOString(),
    metadata: eventData.metadata || {},
  };

  const tx = db.transaction(STORES.ACTIVITY_EVENTS, 'readwrite');
  await runRequest(tx.objectStore(STORES.ACTIVITY_EVENTS).put(record));
  await queueCloudChange(STORES.ACTIVITY_EVENTS, record.id, record);
  return record;
}
