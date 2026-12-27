import { SeatType } from "@/interface/store/SeatTypeInterface";
import { isTauriRuntime } from "./http";

export const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const RECOMMEND_FORCE_REFRESH_MS = 5 * 60 * 1000; // 5 minutes

const SQLITE_DB_PATH = "sqlite:railway_matrix_cache.db";
const LOCAL_STORAGE_KEY = "railwaymatrix_seat_cache_v1";

export const normalizeCity = (city: string): string =>
  city.trim().toLowerCase().replace(/[\s_]+/g, " ");

export const extractTrainModelFromTripNumber = (
  tripNumber: string
): string | null => {
  const match = tripNumber.match(/\((\d+)\)/);
  return match ? match[1] : null;
};

export interface CachedSegmentRecord {
  trainModel: string;
  parentDepartureDate: string; // YYYY-MM-DD
  fromCity: string; // normalized lowercase
  toCity: string; // normalized lowercase
  boardingDate: string; // YYYY-MM-DD
  tripNumber: string;
  departureDateTime: string | null;
  arrivalDateTime: string | null;
  travelTime: string | null;
  seats: SeatType[]; // raw seat_types with online & offline intact; [] = checked & 0
  fetchedAt: number;
}

export interface RecommendationHint {
  origin: string;
  destination: string;
}

export interface ExpectedTrainTarget {
  trainModel: string;
  tripNumber: string;
  parentDepartureDate: string; // YYYY-MM-DD
}

export interface ParsedTripsPayloadResult {
  targetRecord: CachedSegmentRecord | null;
  recommendations: RecommendationHint[];
  allRecords: CachedSegmentRecord[];
}

interface SqliteRow {
  train_model: string;
  parent_departure_date: string;
  from_city: string;
  to_city: string;
  boarding_date: string;
  trip_number: string;
  departure_date_time: string | null;
  arrival_date_time: string | null;
  travel_time: string | null;
  seats_json: string;
  fetched_at: number;
}

interface SqliteDbLike {
  execute: (query: string, bindValues?: unknown[]) => Promise<unknown>;
  select: <T>(query: string, bindValues?: unknown[]) => Promise<T>;
}

const makeCacheKey = (
  trainModel: string,
  parentDepartureDate: string,
  fromCity: string,
  toCity: string
): string =>
  `${trainModel.trim()}|${parentDepartureDate.trim()}|${normalizeCity(fromCity)}|${normalizeCity(toCity)}`;

let dbPromise: Promise<SqliteDbLike | null> | null = null;
let sqliteFailed = false;

const getSqliteDb = async (): Promise<SqliteDbLike | null> => {
  if (!isTauriRuntime() || sqliteFailed) return null;
  if (!dbPromise) {
    dbPromise = (async () => {
      try {
        const { default: Database } = await import("@tauri-apps/plugin-sql");
        const db = (await Database.load(SQLITE_DB_PATH)) as unknown as SqliteDbLike;
        await db.execute(`
          CREATE TABLE IF NOT EXISTS seat_cache (
            train_model TEXT NOT NULL,
            parent_departure_date TEXT NOT NULL,
            from_city TEXT NOT NULL,
            to_city TEXT NOT NULL,
            boarding_date TEXT NOT NULL,
            trip_number TEXT NOT NULL,
            departure_date_time TEXT,
            arrival_date_time TEXT,
            travel_time TEXT,
            seats_json TEXT NOT NULL,
            fetched_at INTEGER NOT NULL,
            PRIMARY KEY (train_model, parent_departure_date, from_city, to_city)
          )
        `);
        const cutoff = Date.now() - CACHE_TTL_MS;
        await db.execute("DELETE FROM seat_cache WHERE fetched_at < $1", [cutoff]);
        return db;
      } catch (err) {
        sqliteFailed = true;
        console.warn("[SeatCache] SQLite unavailable, falling back to localStorage:", err);
        return null;
      }
    })();
  }
  return dbPromise;
};

const readLocalStorageMap = (): Record<string, CachedSegmentRecord> => {
  if (typeof window === "undefined" || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, CachedSegmentRecord>)
      : {};
  } catch {
    return {};
  }
};

const writeLocalStorageMap = (
  map: Record<string, CachedSegmentRecord>
): void => {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Storage quota or private mode failure; ignore gracefully.
  }
};

const pruneLocalStorageMap = (
  map: Record<string, CachedSegmentRecord>,
  now: number
): Record<string, CachedSegmentRecord> => {
  const cutoff = now - CACHE_TTL_MS;
  const pruned: Record<string, CachedSegmentRecord> = {};
  for (const [key, record] of Object.entries(map)) {
    if (record && typeof record.fetchedAt === "number" && record.fetchedAt >= cutoff) {
      pruned[key] = record;
    }
  }
  return pruned;
};

const rowToRecord = (row: SqliteRow): CachedSegmentRecord | null => {
  try {
    const seats = JSON.parse(row.seats_json);
    return {
      trainModel: row.train_model,
      parentDepartureDate: row.parent_departure_date,
      fromCity: row.from_city,
      toCity: row.to_city,
      boardingDate: row.boarding_date,
      tripNumber: row.trip_number,
      departureDateTime: row.departure_date_time,
      arrivalDateTime: row.arrival_date_time,
      travelTime: row.travel_time,
      seats: Array.isArray(seats) ? (seats as SeatType[]) : [],
      fetchedAt: row.fetched_at,
    };
  } catch {
    return null;
  }
};

export const getCachedSegment = async (
  trainModel: string,
  parentDepartureDate: string,
  fromCity: string,
  toCity: string,
  now: number = Date.now()
): Promise<CachedSegmentRecord | null> => {
  const normFrom = normalizeCity(fromCity);
  const normTo = normalizeCity(toCity);
  const cutoff = now - CACHE_TTL_MS;

  const db = await getSqliteDb();
  if (db) {
    try {
      const rows = await db.select<SqliteRow[]>(
        `SELECT train_model, parent_departure_date, from_city, to_city,
                boarding_date, trip_number, departure_date_time, arrival_date_time,
                travel_time, seats_json, fetched_at
         FROM seat_cache
         WHERE train_model = $1
           AND parent_departure_date = $2
           AND from_city = $3
           AND to_city = $4
           AND fetched_at >= $5
         LIMIT 1`,
        [trainModel.trim(), parentDepartureDate.trim(), normFrom, normTo, cutoff]
      );
      if (!rows || rows.length === 0) return null;
      return rowToRecord(rows[0]);
    } catch (err) {
      console.warn("[SeatCache] SQLite select failed:", err);
      return null;
    }
  }

  const map = readLocalStorageMap();
  const key = makeCacheKey(trainModel, parentDepartureDate, normFrom, normTo);
  const record = map[key];
  if (!record || record.fetchedAt < cutoff) {
    return null;
  }
  return record;
};

export const upsertCachedSegments = async (
  records: CachedSegmentRecord[],
  now: number = Date.now()
): Promise<void> => {
  if (records.length === 0) return;

  const db = await getSqliteDb();
  if (db) {
    try {
      const cutoff = now - CACHE_TTL_MS;
      await db.execute("DELETE FROM seat_cache WHERE fetched_at < $1", [cutoff]);
      for (const r of records) {
        await db.execute(
          `INSERT INTO seat_cache (
            train_model, parent_departure_date, from_city, to_city,
            boarding_date, trip_number, departure_date_time, arrival_date_time,
            travel_time, seats_json, fetched_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          ON CONFLICT(train_model, parent_departure_date, from_city, to_city)
          DO UPDATE SET
            boarding_date = excluded.boarding_date,
            trip_number = excluded.trip_number,
            departure_date_time = excluded.departure_date_time,
            arrival_date_time = excluded.arrival_date_time,
            travel_time = excluded.travel_time,
            seats_json = excluded.seats_json,
            fetched_at = excluded.fetched_at`,
          [
            r.trainModel.trim(),
            r.parentDepartureDate.trim(),
            normalizeCity(r.fromCity),
            normalizeCity(r.toCity),
            r.boardingDate.trim(),
            r.tripNumber,
            r.departureDateTime,
            r.arrivalDateTime,
            r.travelTime,
            JSON.stringify(r.seats),
            r.fetchedAt,
          ]
        );
      }
      return;
    } catch (err) {
      console.warn("[SeatCache] SQLite upsert failed:", err);
    }
  }

  const map = pruneLocalStorageMap(readLocalStorageMap(), now);
  for (const r of records) {
    const key = makeCacheKey(
      r.trainModel,
      r.parentDepartureDate,
      r.fromCity,
      r.toCity
    );
    map[key] = {
      ...r,
      trainModel: r.trainModel.trim(),
      parentDepartureDate: r.parentDepartureDate.trim(),
      fromCity: normalizeCity(r.fromCity),
      toCity: normalizeCity(r.toCity),
    };
  }
  writeLocalStorageMap(map);
};

export const clearSeatCache = async (): Promise<void> => {
  const db = await getSqliteDb();
  if (db) {
    try {
      await db.execute("DELETE FROM seat_cache");
    } catch (err) {
      console.warn("[SeatCache] SQLite clear failed:", err);
    }
  }
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      window.localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
};

interface RawSeatType {
  type?: string;
  fare?: string | number;
  vat_amount?: number;
  trip_id?: number;
  trip_route_id?: number;
  seat_counts?: {
    online?: number;
    offline?: number;
    is_divided?: boolean;
  };
}

interface RawTrainEntry {
  trip_number?: string;
  train_model?: string | number;
  departure_date_time?: string | null;
  departure_full_date?: string | null;
  arrival_date_time?: string | null;
  travel_time?: string | null;
  seat_types?: RawSeatType[];
  parent_route?: {
    departure_date?: string | null;
  };
}

interface RawRecommendation {
  origin?: string;
  destination?: string;
}

const mapSeatType = (raw: RawSeatType): SeatType | null => {
  if (!raw?.type) return null;
  return {
    type: String(raw.type),
    fare: String(raw.fare ?? "0"),
    vat_amount: Number(raw.vat_amount ?? 0),
    trip_id: raw.trip_id,
    trip_route_id: raw.trip_route_id,
    seat_counts: {
      online: Number(raw.seat_counts?.online ?? 0),
      offline: Number(raw.seat_counts?.offline ?? 0),
      is_divided: raw.seat_counts?.is_divided,
    },
  };
};

/**
 * Parses ALL trains in a `search-trips-v2` payload, caches every one under its exact
 * `(trainModel, parentDepartureDate, normalizedFrom, normalizedTo)` key, and returns
 * the matching target record (synthesizing an empty record if the target run wasn't found).
 */
export const parseAndCacheTripsPayload = async (
  json: unknown,
  queriedFrom: string,
  queriedTo: string,
  queriedBoardingIso: string,
  expectedTarget?: ExpectedTrainTarget,
  now: number = Date.now()
): Promise<ParsedTripsPayloadResult> => {
  const payload = json as {
    data?: {
      trains?: RawTrainEntry[];
      recommendations?: RawRecommendation[];
    } | null;
  } | null;

  // Reject malformed or soft-error HTTP 200 envelopes (e.g. `{ data: null }` or
  // `{ error: ... }`) so we NEVER synthesize/cache a false 0-seat record.
  if (!Array.isArray(payload?.data?.trains)) {
    return {
      targetRecord: null,
      recommendations: [],
      allRecords: [],
    };
  }

  const trains = payload.data.trains;
  const rawRecs = Array.isArray(payload.data.recommendations)
    ? payload.data.recommendations
    : [];

  const recommendations: RecommendationHint[] = rawRecs
    .filter((rec): rec is { origin: string; destination: string } =>
      Boolean(rec?.origin && rec?.destination)
    )
    .map((rec) => ({
      origin: rec.origin.trim(),
      destination: rec.destination.trim(),
    }));

  const normFrom = normalizeCity(queriedFrom);
  const normTo = normalizeCity(queriedTo);

  const allRecords: CachedSegmentRecord[] = [];
  for (const train of trains) {
    const tripNumber = (train.trip_number || "").trim();
    const trainModel =
      train.train_model != null && String(train.train_model).trim() !== ""
        ? String(train.train_model).trim()
        : extractTrainModelFromTripNumber(tripNumber);

    if (!trainModel) continue;

    const parentDepartureDate = (
      train.parent_route?.departure_date ||
      train.departure_full_date ||
      queriedBoardingIso
    ).trim();

    const boardingDate = (train.departure_full_date || queriedBoardingIso).trim();
    const seats = Array.isArray(train.seat_types)
      ? train.seat_types
          .map(mapSeatType)
          .filter((s): s is SeatType => s !== null)
      : [];

    allRecords.push({
      trainModel,
      parentDepartureDate,
      fromCity: normFrom,
      toCity: normTo,
      boardingDate,
      tripNumber,
      departureDateTime: train.departure_date_time ?? null,
      arrivalDateTime: train.arrival_date_time ?? null,
      travelTime: train.travel_time ?? null,
      seats,
      fetchedAt: now,
    });
  }

  let targetRecord: CachedSegmentRecord | null = null;
  if (expectedTarget) {
    targetRecord =
      allRecords.find(
        (r) =>
          r.trainModel === expectedTarget.trainModel.trim() &&
          r.parentDepartureDate === expectedTarget.parentDepartureDate.trim()
      ) ?? null;

    if (!targetRecord) {
      // Cache empty record for the expected run so we don't keep re-querying it.
      targetRecord = {
        trainModel: expectedTarget.trainModel.trim(),
        parentDepartureDate: expectedTarget.parentDepartureDate.trim(),
        fromCity: normFrom,
        toCity: normTo,
        boardingDate: queriedBoardingIso,
        tripNumber: expectedTarget.tripNumber,
        departureDateTime: null,
        arrivalDateTime: null,
        travelTime: null,
        seats: [],
        fetchedAt: now,
      };
      allRecords.push(targetRecord);
    }
  }

  await upsertCachedSegments(allRecords, now);

  return {
    targetRecord,
    recommendations,
    allRecords,
  };
};
