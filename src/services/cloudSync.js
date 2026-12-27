import { supabase } from '../lib/supabase.js';
import {
  getPendingCloudChanges,
  removePendingCloudChanges,
} from './storage.js';

const inFlightFlushes = new Map();

async function flushAccountQueue(userId) {
  const queued = await getPendingCloudChanges();
  const changes = queued.filter((change) => change.userId === userId);
  let syncedCount = 0;

  const fileChanges = changes.filter((change) => change.collection === 'files');
  for (const change of fileChanges) {
    if (change.operation === 'delete') {
      const { error } = await supabase.storage
        .from('studymate-files')
        .remove([change.recordId]);
      if (error) throw new Error(`Could not delete a cloud file: ${error.message}`);
    } else {
      const { blob, type } = change.payload || {};
      if (!(blob instanceof Blob)) {
        throw new Error(`Queued file ${change.recordId} is missing its file data.`);
      }
      const { error } = await supabase.storage
        .from('studymate-files')
        .upload(change.recordId, blob, {
          upsert: true,
          contentType: type || blob.type || 'application/octet-stream',
        });
      if (error) throw new Error(`Could not upload a file to your account: ${error.message}`);
    }
    await removePendingCloudChanges([change.id]);
    syncedCount += 1;
  }

  const recordChanges = changes.filter((change) => change.collection !== 'files');
  const upserts = recordChanges.filter((change) => change.operation === 'upsert');
  if (upserts.length > 0) {
    const rows = upserts.map((change) => ({
      user_id: userId,
      collection: change.collection,
      record_id: change.recordId,
      payload: change.payload,
      updated_at: change.updatedAt,
    }));
    const { error } = await supabase
      .from('studymate_records')
      .upsert(rows, { onConflict: 'user_id,collection,record_id' });
    if (error) throw new Error(`Could not sync StudyMate data: ${error.message}`);
    await removePendingCloudChanges(upserts.map((change) => change.id));
    syncedCount += upserts.length;
  }

  const deletesByCollection = new Map();
  for (const change of recordChanges.filter((item) => item.operation === 'delete')) {
    const ids = deletesByCollection.get(change.collection) || [];
    ids.push(change.recordId);
    deletesByCollection.set(change.collection, ids);
  }
  for (const [collection, recordIds] of deletesByCollection) {
    const { error } = await supabase
      .from('studymate_records')
      .delete()
      .eq('user_id', userId)
      .eq('collection', collection)
      .in('record_id', recordIds);
    if (error) throw new Error(`Could not sync deleted StudyMate data: ${error.message}`);

    const syncedDeletes = recordChanges.filter(
      (change) => change.collection === collection && change.operation === 'delete',
    );
    await removePendingCloudChanges(syncedDeletes.map((change) => change.id));
    syncedCount += syncedDeletes.length;
  }

  return syncedCount;
}

export function flushPendingCloudChanges(userId) {
  if (!userId) return Promise.resolve(0);
  if (inFlightFlushes.has(userId)) return inFlightFlushes.get(userId);

  const flush = flushAccountQueue(userId).finally(() => {
    inFlightFlushes.delete(userId);
  });
  inFlightFlushes.set(userId, flush);
  return flush;
}

export async function fetchCloudStudyRecords(userId) {
  const { data, error } = await supabase
    .from('studymate_records')
    .select('collection, record_id, payload, updated_at')
    .eq('user_id', userId);

  if (error) throw new Error(`Could not load your cloud data: ${error.message}`);
  return data || [];
}

