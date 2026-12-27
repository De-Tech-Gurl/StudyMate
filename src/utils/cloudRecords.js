const RECORD_COLLECTIONS = [
  'resources',
  'readingLogs',
  'schedules',
  'notifications',
  'appSessions',
  'studySessions',
  'activityEvents',
  'tasks',
];

export function groupCloudStudyRecords(rows) {
  if (!Array.isArray(rows)) {
    throw new TypeError('Cloud StudyMate records must be an array.');
  }

  const grouped = Object.fromEntries(RECORD_COLLECTIONS.map((name) => [name, []]));
  for (const row of rows) {
    const records = grouped[row?.collection];
    if (!records || !row.payload || row.payload.id !== row.record_id) {
      throw new Error('Cloud data contains an unsupported or invalid StudyMate record.');
    }
    records.push(row.payload);
  }

  return grouped;
}
