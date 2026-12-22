import { openDB, type IDBPDatabase } from "idb";
import { fetchMonthPrayerTimes } from "./api";
import type { PrayerTime } from "./types";

const DB_NAME = "prayer-times-db";
const DB_VERSION = 2; // v2: records hold both Asr times and are keyed by country too
const STORE_NAME = "monthly-data";

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB(): Promise<IDBPDatabase> {
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Only a cache of public data: older records are simply fetched again.
      if (db.objectStoreNames.contains(STORE_NAME)) db.deleteObjectStore(STORE_NAME);
      db.createObjectStore(STORE_NAME, { keyPath: "key" });
    },
    blocking(_current, _next, event) {
      (event.target as IDBDatabase).close();
      dbPromise = null;
    },
  });
  return dbPromise;
}

const inFlight = new Map<string, Promise<PrayerTime[]>>();

// One month, from the cache when possible, otherwise from the API.
export function loadMonth(
  city: string,
  country: string,
  year: number,
  month: number
): Promise<PrayerTime[]> {
  const key = `${city}|${country}|${year}-${month}`.toLowerCase();
  const pending = inFlight.get(key);
  if (pending) return pending;

  const request = (async () => {
    const db = await getDB();
    const record = await db.get(STORE_NAME, key);
    if (record) return record.data as PrayerTime[];
    const data = await fetchMonthPrayerTimes(city, country, year, month);
    await db.put(STORE_NAME, { key, data });
    return data;
  })().finally(() => inFlight.delete(key));

  inFlight.set(key, request);
  return request;
}
