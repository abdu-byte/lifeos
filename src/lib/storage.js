// LifeOS cloud storage layer — the ONLY file that talks to Firestore.
//
// Architecture (this is the fix for the "yesterday's data disappeared" bug):
//
//   users/{uid}                          → profile doc (owned by AuthContext)
//   users/{uid}/meta/config              → ONE small doc: current tasks list,
//                                           settings, active timer, achievements
//   users/{uid}/dailyRecords/{YYYY-MM-DD} → ONE document PER CALENDAR DAY
//
// The previous version kept every day inside a single "days" document as one
// giant JS object, then rewrote that *entire* object on every change. On a
// cold load (new device, cleared cache, slow network) the app would create
// today's empty record against locally-empty state and write it back before
// the real historical data had finished loading — silently wiping out every
// previous day in that same write. Splitting each date into its own document
// makes that structurally impossible: writing today's record only ever
// touches today's document, and can never overwrite any other date.
//
// Offline resilience is handled by Firestore's own persistent local cache
// (enabled in firebase.js) rather than a hand-rolled queue: writes made
// offline are queued on-device automatically and flushed the moment
// connectivity returns.

import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  onSnapshot,
  collection,
  query,
  where,
  orderBy,
  writeBatch,
  documentId,
} from "firebase/firestore";
import { db } from "./firebase";

const cacheNs = (uid) => `lifeos.cache.${uid}.`;

function cacheGet(uid, key, fallback) {
  try {
    const raw = localStorage.getItem(cacheNs(uid) + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function cacheSet(uid, key, value) {
  try {
    localStorage.setItem(cacheNs(uid) + key, JSON.stringify(value));
  } catch {
    /* storage full/unavailable — Firestore + its own offline cache remain authoritative */
  }
}

export function clearLocalCache(uid) {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(cacheNs(uid)))
    .forEach((k) => localStorage.removeItem(k));
}

// ---------------------------------------------------------------------------
// Config doc — current tasks/settings/timer/achievements. Small, single
// document by design: there is only ever one "current" version of these, so
// the single-doc-overwrite risk that bit the daily records doesn't apply here.
// ---------------------------------------------------------------------------

const configRef = (uid) => doc(db, "users", uid, "meta", "config");

export function readConfigCache(uid, fallback) {
  return cacheGet(uid, "config", fallback);
}

export function subscribeConfig(uid, onChange, onError) {
  return onSnapshot(
    configRef(uid),
    (snap) => {
      const value = snap.exists() ? snap.data() : null;
      if (value) cacheSet(uid, "config", value);
      onChange(value);
    },
    (e) => {
      console.error("LifeOS: config subscription error", e);
      onError?.(e);
    }
  );
}

export async function writeConfig(uid, patch) {
  const merged = { ...readConfigCache(uid, {}), ...patch };
  cacheSet(uid, "config", merged);
  await setDoc(configRef(uid), { ...patch, updatedAt: Date.now() }, { merge: true });
}

// ---------------------------------------------------------------------------
// Daily records — one Firestore document per calendar day. This is the core
// fix: every read/write here is scoped to a single {date}, so no operation
// can ever touch, merge over, or delete a different day.
// ---------------------------------------------------------------------------

const dailyCol = (uid) => collection(db, "users", uid, "dailyRecords");
const dailyRef = (uid, date) => doc(db, "users", uid, "dailyRecords", date);

export function readDaysCache(uid) {
  return cacheGet(uid, "days", {});
}

// Live collection listener: fires with the full up-to-date map of every
// stored day whenever anything changes, on this device or another one.
export function subscribeDailyRecords(uid, onChange, onError) {
  return onSnapshot(
    dailyCol(uid),
    (snap) => {
      const map = {};
      snap.forEach((d) => (map[d.id] = d.data()));
      cacheSet(uid, "days", map);
      onChange(map);
    },
    (e) => {
      console.error("LifeOS: daily records subscription error", e);
      onError?.(e);
    }
  );
}

// Writes ONLY the given date's document — cannot affect any other date.
export async function writeDailyRecord(uid, date, record) {
  const days = readDaysCache(uid);
  days[date] = record;
  cacheSet(uid, "days", days);
  await setDoc(dailyRef(uid, date), record);
}

export async function deleteDailyRecord(uid, date) {
  const days = readDaysCache(uid);
  delete days[date];
  cacheSet(uid, "days", days);
  await deleteDoc(dailyRef(uid, date));
}

// One-shot range fetch (date-string doc IDs sort lexicographically the same
// as chronologically for YYYY-MM-DD, so a documentId() range query works).
export async function fetchDailyRecordsInRange(uid, startKey, endKey) {
  const q =
    startKey && endKey
      ? query(dailyCol(uid), where(documentId(), ">=", startKey), where(documentId(), "<=", endKey), orderBy(documentId()))
      : query(dailyCol(uid), orderBy(documentId()));
  const snap = await getDocs(q);
  const map = {};
  snap.forEach((d) => (map[d.id] = d.data()));
  return map;
}

export async function deleteDailyRecordsInRange(uid, startKey, endKey) {
  const map = await fetchDailyRecordsInRange(uid, startKey, endKey);
  const keys = Object.keys(map);
  // Firestore batches cap at 500 writes — chunk defensively.
  for (let i = 0; i < keys.length; i += 400) {
    const batch = writeBatch(db);
    keys.slice(i, i + 400).forEach((k) => batch.delete(dailyRef(uid, k)));
    await batch.commit();
  }
  const days = readDaysCache(uid);
  keys.forEach((k) => delete days[k]);
  cacheSet(uid, "days", days);
  return keys.length;
}

export async function deleteAllDailyRecords(uid) {
  return deleteDailyRecordsInRange(uid, null, null);
}

// ---------------------------------------------------------------------------
// Backup helpers — internal/technical use (see Settings → Advanced). The
// user-facing export is the Excel workbook in lib/excelExport.js.
// ---------------------------------------------------------------------------

export async function exportAllRaw(uid) {
  const [config, days] = await Promise.all([getDoc(configRef(uid)).then((s) => (s.exists() ? s.data() : {})), fetchDailyRecordsInRange(uid, null, null)]);
  return { config, days };
}

export async function importAllRaw(uid, data) {
  if (data.config) await writeConfig(uid, data.config);
  if (data.days) {
    for (const [date, record] of Object.entries(data.days)) {
      await writeDailyRecord(uid, date, record);
    }
  }
}

export async function resetAllData(uid) {
  clearLocalCache(uid);
  await deleteAllDailyRecords(uid);
  await deleteDoc(configRef(uid)).catch(() => {});
}
