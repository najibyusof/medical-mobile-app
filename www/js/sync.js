// Offline sync: bootstrap (full bundle), changes (incremental merge), acknowledge.
import { get, post } from './api.js';
import { getItem, setItem } from './db.js';

const CACHE_KEY = 'cache';

const PATIENT_SECTIONS = [
  'conditions', 'allergies', 'medical_history', 'procedures', 'admissions', 'consultations',
  'medications', 'medication_history', 'appointments', 'lab_reports', 'vital_signs',
  'health_measurements', 'documents', 'timeline', 'treatment_plans', 'treatment_records',
  'follow_ups', 'adverse_reactions'
];

export async function loadCache() { return getItem(CACHE_KEY); }
export async function saveCache(cache) { return setItem(CACHE_KEY, cache); }
export async function clearCache() { return setItem(CACHE_KEY, null); }

function normalizeBundle(bundle) {
  const out = { id: bundle.id, profile: bundle.profile || {}, has_changes: false };
  PATIENT_SECTIONS.forEach((key) => {
    const section = bundle[key];
    if (section && Array.isArray(section.items)) out[key] = { items: section.items, removed: [] };
    else out[key] = { items: [], removed: [] };
  });
  return out;
}

function countItems(bundle) {
  let n = 0;
  PATIENT_SECTIONS.forEach((key) => { n += (bundle[key] && bundle[key].items ? bundle[key].items.length : 0); });
  return n;
}

export function mergeChanges(cache, changes) {
  (changes.revoked_patient_ids || []).forEach((id) => { delete cache.patients[id]; });

  (changes.patients || []).forEach((incoming) => {
    const existing = cache.patients[incoming.id];
    if (!existing) {
      cache.patients[incoming.id] = normalizeBundle(incoming);
      return;
    }
    if (incoming.profile) {
      existing.profile = Object.assign({}, existing.profile || {}, incoming.profile);
      if (!incoming.profile.full_name) existing.profile = incoming.profile;
    }
    PATIENT_SECTIONS.forEach((key) => {
      const section = incoming[key];
      if (!section || !Array.isArray(section.items)) return;
      if (key === 'timeline') {
        existing[key] = { items: section.items, removed: [] };
        return;
      }
      const current = existing[key] || { items: [], removed: [] };
      const removed = new Set(section.removed || []);
      const map = new Map();
      current.items.forEach((item) => { if (!removed.has(item.id)) map.set(String(item.id), item); });
      section.items.forEach((item) => {
        if (!removed.has(item.id)) map.set(String(item.id), Object.assign({}, map.get(String(item.id)) || {}, item));
      });
      existing[key] = { items: Array.from(map.values()), removed: [] };
    });
    existing.has_changes = false;
  });

  cache.lastSyncAt = changes.server_time;
  cache.syncVersion = changes.sync_version || changes.server_time;
  const ttlHours = changes.cache_ttl_hours || cache.cacheTtlHours || 24;
  cache.cacheTtlHours = ttlHours;
  cache.expiresAt = Date.now() + ttlHours * 3600 * 1000;
  cache.families = cache.families || [];
  return cache;
}

export async function syncAll(deviceId, existingCache) {
  let cache = existingCache;
  if (!cache || !cache.patients) {
    const res = await get('sync/bootstrap', { device_id: deviceId });
    const data = res.data;
    const patients = {};
    (data.patients || []).forEach((b) => { patients[b.id] = normalizeBundle(b); });
    cache = {
      families: data.families || [],
      patients,
      lastSyncAt: data.server_time,
      syncVersion: data.sync_version,
      cacheTtlHours: data.cache_ttl_hours || 24,
      expiresAt: Date.now() + (data.cache_ttl_hours || 24) * 3600 * 1000
    };
  } else {
    const known = Object.keys(cache.patients);
    const res = await get('sync/changes', {
      device_id: deviceId,
      since: cache.syncVersion || cache.lastSyncAt,
      known_patient_ids: known
    });
    cache = mergeChanges(cache, res.data);
  }

  const counts = { patients: Object.keys(cache.patients).length };
  Object.values(cache.patients).forEach((b) => { counts[b.id] = countItems(b); });

  try {
    await post('sync/acknowledge', { device_id: deviceId, sync_version: cache.syncVersion, entity_counts: counts });
  } catch (e) {
    // Acknowledgements are retried on the next sync; the local cache is still valid.
  }
  await saveCache(cache);
  return cache;
}
