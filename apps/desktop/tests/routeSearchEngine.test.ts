import { describe, expect, test } from "bun:test";
import {
  bookingOpensOnDate,
  computeDayOffsets,
  expectedParentDepartureDate,
  getWeekdayShort,
  isIsoDateBeyondBookingWindow,
  isParentDateOffDay,
  maxBookableIsoDate,
  stopBoardingIsoDate,
} from "../src/utils/journeyDates";
import {
  NORMAL_CALL_DELAY_MS,
  PairFetchOutcome,
  RETRY_CALL_DELAY_MS,
  RouteSearchDependencies,
  findBestSegmentedRoute,
} from "../src/utils/routeSearchEngine";
import {
  CACHE_TTL_MS,
  CachedSegmentRecord,
  RECOMMEND_FORCE_REFRESH_MS,
  getCachedSegment,
  normalizeCity,
  parseAndCacheTripsPayload,
  upsertCachedSegments,
} from "../src/utils/seatCacheDb";
import {
  extractTrainModelNumber,
  isLoadedRouteMatchingSelection,
} from "../src/utils/routeSelection";
import {
  AUTOCOMPLETE_DEFAULT_FILTER,
  AUTOCOMPLETE_STATION_FILTER,
} from "../src/utils/dropdownConfig";
import { useAuthorizationStore } from "../src/store/AuthorizationStore";
import { useJourneyStore } from "../src/store/journeyStore";
import { useRouteSearchStore } from "../src/store/routeSearchStore";
import { useTrainStore } from "../src/store/trainStore";

const ROUTE_AK = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"];
const TODAY_DHAKA = "2026-12-27";
const JOURNEY_DATE = "2026-12-28";

const makeSeat = (online: number, offline = 0, type = "S_CHAIR", fare = "100") => [
  {
    type,
    fare,
    vat_amount: 0,
    seat_counts: { online, offline, is_divided: true },
  },
];

const makeRecord = (
  fromCity: string,
  toCity: string,
  online: number,
  offline = 0,
  overrides: Partial<CachedSegmentRecord> = {}
): CachedSegmentRecord => ({
  trainModel: "760",
  parentDepartureDate: JOURNEY_DATE,
  fromCity: normalizeCity(fromCity),
  toCity: normalizeCity(toCity),
  boardingDate: JOURNEY_DATE,
  tripNumber: "TEST EXPRESS (760)",
  departureDateTime: "28 Dec, 04:00 pm",
  arrivalDateTime: "28 Dec, 05:00 pm",
  travelTime: "01h 00m",
  seats: online > 0 || offline > 0 ? makeSeat(online, offline) : [],
  fetchedAt: Date.now(),
  ...overrides,
});

function createHarness(
  availableEdges: Record<string, { online: number; offline?: number }>,
  options: {
    routeList?: string[];
    customFetch?: (
      from: string,
      to: string,
      attemptIndex: number
    ) => PairFetchOutcome;
    useCache?: boolean;
    sleepOverride?: (ms: number, signal: AbortSignal) => Promise<void>;
    useDefaultTiming?: boolean;
    todayDhaka?: string;
  } = {}
) {
  const routeList = options.routeList ?? ROUTE_AK;
  const cache = new Map<string, CachedSegmentRecord>();
  const calls: string[] = [];
  const sleepCalls: number[] = [];
  const attemptCounts = new Map<string, number>();

  const cacheKey = (m: string, p: string, f: string, t: string) =>
    `${m}|${p}|${normalizeCity(f)}|${normalizeCity(t)}`;

  const deps: RouteSearchDependencies = {
    getCache: async (m, p, f, t) => cache.get(cacheKey(m, p, f, t)) ?? null,
    fetchPair: async ({
      fromCity,
      toCity,
      boardingIso,
      trainModel,
      tripNumber,
      parentDepartureDate,
    }) => {
      const pairKey = `${fromCity}->${toCity}`;
      calls.push(pairKey);
      const attempt = attemptCounts.get(pairKey) ?? 0;
      attemptCounts.set(pairKey, attempt + 1);

      if (options.customFetch) {
        const out = options.customFetch(fromCity, toCity, attempt);
        if (out.status === "ok" && options.useCache !== false) {
          cache.set(
            cacheKey(trainModel, parentDepartureDate, fromCity, toCity),
            out.record
          );
        }
        return out;
      }

      const spec = availableEdges[pairKey] ?? { online: 0, offline: 0 };
      const record = makeRecord(fromCity, toCity, spec.online, spec.offline ?? 0, {
        trainModel,
        tripNumber,
        parentDepartureDate,
        boardingDate: boardingIso,
      });
      if (options.useCache !== false) {
        cache.set(
          cacheKey(trainModel, parentDepartureDate, fromCity, toCity),
          record
        );
      }
      return { status: "ok", record, recommendations: [] };
    },
    sleep:
      options.sleepOverride ??
      (async (ms: number) => {
        sleepCalls.push(ms);
      }),
    ...(options.useDefaultTiming
      ? {}
      : { humanPauseMs: () => 0, retryDelayMs: 0 }),
    todayDhaka: options.todayDhaka ?? TODAY_DHAKA,
  };

  return { deps, cache, calls, sleepCalls, routeList };
}

describe("journeyDates overnight & relative offset math", () => {
  test("computes DHUMKETU EXPRESS (770) overnight offsets relative to boarding stop", () => {
    const stops = [
      { arrival_time: null, departure_time: "11:20 pm BST" }, // 0 Rajshahi (day 0)
      { arrival_time: "12:05 am BST", departure_time: "12:07 am BST" }, // 1 Abdulpur (day 1)
      { arrival_time: "12:22 am BST", departure_time: "12:24 am BST" }, // 2 Ishwardi Bypass (day 1)
      { arrival_time: "04:40 am BST", departure_time: null }, // 3 Dhaka (day 1)
    ];
    const offsets = computeDayOffsets(stops);
    expect(offsets).toEqual([0, 1, 1, 1]);

    // Boarding at Rajshahi (0) on 2026-12-28: Abdulpur boards on 2026-12-29.
    expect(stopBoardingIsoDate("2026-12-28", offsets, 0, 0)).toBe("2026-12-28");
    expect(stopBoardingIsoDate("2026-12-28", offsets, 1, 0)).toBe("2026-12-29");
    expect(expectedParentDepartureDate("2026-12-28", offsets, 0)).toBe(
      "2026-12-28"
    );

    // Boarding at Abdulpur (1) on 2026-12-28: MUST stay on 2026-12-28 (not 2026-12-29!).
    expect(stopBoardingIsoDate("2026-12-28", offsets, 1, 1)).toBe("2026-12-28");
    expect(stopBoardingIsoDate("2026-12-28", offsets, 2, 1)).toBe("2026-12-28");
    expect(expectedParentDepartureDate("2026-12-28", offsets, 1)).toBe(
      "2026-12-27"
    );
  });

  test("handles missing/null intermediate stop times without disabling offsets", () => {
    const stops = [
      { arrival_time: null, departure_time: "11:00 pm BST" },
      { arrival_time: null, departure_time: null }, // unreadable/missing intermediate stop
      { arrival_time: "01:10 am BST", departure_time: "01:15 am BST" },
      { arrival_time: "05:00 am BST", departure_time: null },
    ];
    expect(computeDayOffsets(stops)).toEqual([0, 0, 1, 1]);
  });

  test("PADMA EXPRESS (760) daytime schedule keeps all offsets at 0", () => {
    const stops = [
      { arrival_time: null, departure_time: "04:00 pm BST" },
      { arrival_time: "04:45 pm BST", departure_time: "04:47 pm BST" },
      { arrival_time: "09:15 pm BST", departure_time: null },
    ];
    expect(computeDayOffsets(stops)).toEqual([0, 0, 0]);
  });

  test("booking window follows the official 10-day -> freeze -> 7-day transition", () => {
    // 2026-12-27: 10-day rule
    expect(maxBookableIsoDate("2026-12-27")).toBe("2027-01-06");
    expect(isIsoDateBeyondBookingWindow("2027-01-06", "2026-12-27")).toBe(false);
    expect(isIsoDateBeyondBookingWindow("2027-01-07", "2026-12-27")).toBe(true);
    expect(bookingOpensOnDate("2027-01-07")).toBe("28-Dec-2026");

    // 2026-12-28: last day of 10-day rule
    expect(maxBookableIsoDate("2026-12-28")).toBe("2027-01-07");
    expect(isIsoDateBeyondBookingWindow("2027-01-07", "2026-12-28")).toBe(false);
    expect(isIsoDateBeyondBookingWindow("2027-01-08", "2026-12-28")).toBe(true);
    expect(bookingOpensOnDate("2027-01-08")).toBe("01-Jan-2027");

    // 2026-12-29..31: freeze, no new journey dates open
    for (const freezeDay of ["2026-12-29", "2026-12-30", "2026-12-31"]) {
      expect(maxBookableIsoDate(freezeDay)).toBe("2027-01-07");
      expect(isIsoDateBeyondBookingWindow("2027-01-07", freezeDay)).toBe(false);
      expect(isIsoDateBeyondBookingWindow("2027-01-08", freezeDay)).toBe(true);
    }

    // 2027-01-01: new 7-day rule effective
    expect(maxBookableIsoDate("2027-01-01")).toBe("2027-01-08");
    expect(isIsoDateBeyondBookingWindow("2027-01-08", "2027-01-01")).toBe(false);
    expect(isIsoDateBeyondBookingWindow("2027-01-09", "2027-01-01")).toBe(true);
    expect(bookingOpensOnDate("2027-01-09")).toBe("02-Jan-2027");
  });
});

describe("findBestSegmentedRoute K = 1..4 sequential search", () => {
  test("direct A -> K takes 1 call, 0 calls on cached repeat, 1 call on Force Refresh", async () => {
    const h = createHarness({ "A->K": { online: 3 } });
    const baseInput = {
      routeList: h.routeList,
      stopDayOffsets: h.routeList.map(() => 0),
      startIndex: 0,
      endIndex: 10,
      journeyDateIso: JOURNEY_DATE,
      trainModel: "760",
      tripNumber: "TEST EXPRESS (760)",
      parentDepartureDate: JOURNEY_DATE,
      signal: new AbortController().signal,
    };

    const first = await findBestSegmentedRoute(baseInput, h.deps);
    expect(first.status).toBe("found");
    expect(first.pathIndices).toEqual([0, 10]);
    expect(first.apiCalls).toBe(1);
    expect(first.cacheHits).toBe(0);

    const second = await findBestSegmentedRoute(baseInput, h.deps);
    expect(second.status).toBe("found");
    expect(second.apiCalls).toBe(0);
    expect(second.cacheHits).toBe(1);

    const refreshed = await findBestSegmentedRoute(
      { ...baseInput, forceRefresh: true },
      h.deps
    );
    expect(refreshed.status).toBe("found");
    expect(refreshed.apiCalls).toBe(1);
    expect(refreshed.cacheHits).toBe(0);
  });

  test("2-ticket A -> H -> K takes exact 5 calls and marks J, I as dead", async () => {
    const h = createHarness({
      "H->K": { online: 2 },
      "A->H": { online: 4 },
    });

    const result = await findBestSegmentedRoute(
      {
        routeList: h.routeList,
        stopDayOffsets: h.routeList.map(() => 0),
        startIndex: 0,
        endIndex: 10,
        journeyDateIso: JOURNEY_DATE,
        trainModel: "760",
        tripNumber: "TEST EXPRESS (760)",
        parentDepartureDate: JOURNEY_DATE,
        signal: new AbortController().signal,
      },
      h.deps
    );

    expect(result.status).toBe("found");
    expect(result.pathIndices).toEqual([0, 7, 10]);
    expect(h.calls).toEqual(["A->K", "J->K", "I->K", "H->K", "A->H"]);
    expect(result.deadStopIndices).toEqual([8, 9]);
  });

  test("prioritizes in-range recommendations hint in Phase 2", async () => {
    const h = createHarness({
      "E->K": { online: 2 },
      "A->E": { online: 1 },
    });

    const result = await findBestSegmentedRoute(
      {
        routeList: h.routeList,
        stopDayOffsets: h.routeList.map(() => 0),
        startIndex: 0,
        endIndex: 10,
        journeyDateIso: JOURNEY_DATE,
        trainModel: "760",
        tripNumber: "TEST EXPRESS (760)",
        parentDepartureDate: JOURNEY_DATE,
        initialRecommendations: [{ origin: "e", destination: "K" }],
        signal: new AbortController().signal,
      },
      h.deps
    );

    expect(result.status).toBe("found");
    expect(result.pathIndices).toEqual([0, 4, 10]);
    expect(h.calls).toEqual(["A->K", "E->K", "A->E"]);
  });

  test("3-ticket tie-breaking picks A -> D -> E -> K over A -> C -> F -> K and A -> C -> E -> K", async () => {
    const h = createHarness({
      "A->D": { online: 2 },
      "D->E": { online: 2 },
      "E->K": { online: 2 },
      "A->C": { online: 5 },
      "C->E": { online: 5 },
      "C->F": { online: 5 },
      "F->K": { online: 5 },
    });

    const result = await findBestSegmentedRoute(
      {
        routeList: h.routeList,
        stopDayOffsets: h.routeList.map(() => 0),
        startIndex: 0,
        endIndex: 10,
        journeyDateIso: JOURNEY_DATE,
        trainModel: "760",
        tripNumber: "TEST EXPRESS (760)",
        parentDepartureDate: JOURNEY_DATE,
        signal: new AbortController().signal,
      },
      h.deps
    );

    expect(result.status).toBe("found");
    expect(result.pathIndices).toEqual([0, 3, 4, 10]);
    expect(h.calls.includes("A->C")).toBe(false);
  });

  test("does NOT prematurely prune E when E -> G is available (A -> D -> E -> G)", async () => {
    const routeList = ["A", "B", "C", "D", "E", "F", "G"];
    const h = createHarness(
      {
        "A->D": { online: 1 },
        "D->E": { online: 1 },
        "E->G": { online: 1 },
      },
      { routeList }
    );

    const result = await findBestSegmentedRoute(
      {
        routeList,
        stopDayOffsets: routeList.map(() => 0),
        startIndex: 0,
        endIndex: 6,
        journeyDateIso: JOURNEY_DATE,
        trainModel: "760",
        tripNumber: "TEST EXPRESS (760)",
        parentDepartureDate: JOURNEY_DATE,
        signal: new AbortController().signal,
      },
      h.deps
    );

    expect(result.status).toBe("found");
    expect(result.pathIndices).toEqual([0, 3, 4, 6]);
  });

  test("finds 4-ticket route A -> m1 -> m2 -> y -> K skipping S1, L1, and dead for m2", async () => {
    const routeList = ["A", "B", "C", "D", "E", "F", "G"];
    // S1 = {B}, L1 = {F}, dead = {}, candidate m2 = {E, D, C}
    const h = createHarness(
      {
        "A->B": { online: 2 },
        "B->D": { online: 2 },
        "D->F": { online: 2 },
        "F->G": { online: 2 },
      },
      { routeList }
    );

    const result = await findBestSegmentedRoute(
      {
        routeList,
        stopDayOffsets: routeList.map(() => 0),
        startIndex: 0,
        endIndex: 6,
        journeyDateIso: JOURNEY_DATE,
        trainModel: "760",
        tripNumber: "TEST EXPRESS (760)",
        parentDepartureDate: JOURNEY_DATE,
        signal: new AbortController().signal,
      },
      h.deps
    );

    expect(result.status).toBe("found");
    expect(result.pathIndices).toEqual([0, 1, 3, 5, 6]);
    // Verify B (in S1) and F (in L1) were never queried as m2 -> F in Phase 4
    expect(h.calls.filter((c) => c === "B->F").length).toBe(1); // only Phase 3
  });

  test("totally sold-out 11-stop A -> K takes exact 10 calls and stops after Phase 2", async () => {
    const h = createHarness({});

    const result = await findBestSegmentedRoute(
      {
        routeList: h.routeList,
        stopDayOffsets: h.routeList.map(() => 0),
        startIndex: 0,
        endIndex: 10,
        journeyDateIso: JOURNEY_DATE,
        trainModel: "760",
        tripNumber: "TEST EXPRESS (760)",
        parentDepartureDate: JOURNEY_DATE,
        signal: new AbortController().signal,
      },
      h.deps
    );

    expect(result.status).toBe("not_found");
    expect(result.apiCalls).toBe(10);
    expect(h.calls).toEqual([
      "A->K",
      "J->K",
      "I->K",
      "H->K",
      "G->K",
      "F->K",
      "E->K",
      "D->K",
      "C->K",
      "B->K",
    ]);
    expect(result.deadStopIndices).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  test("counter-only seats ({ online: 0, offline: 10 }) are treated as available (Counter + Online)", async () => {
    const routeList = ["A", "B", "C"];
    const h = createHarness(
      {
        "A->C": { online: 0, offline: 10 },
      },
      { routeList }
    );

    const result = await findBestSegmentedRoute(
      {
        routeList,
        stopDayOffsets: [0, 0, 0],
        startIndex: 0,
        endIndex: 2,
        journeyDateIso: JOURNEY_DATE,
        trainModel: "760",
        tripNumber: "TEST EXPRESS (760)",
        parentDepartureDate: JOURNEY_DATE,
        signal: new AbortController().signal,
      },
      h.deps
    );

    expect(result.status).toBe("found");
    expect(result.pathIndices).toEqual([0, 2]);
    expect(h.calls).toEqual(["A->C"]);

    const hEmpty = createHarness(
      {
        "A->C": { online: 0, offline: 0 },
        "B->C": { online: 0, offline: 0 },
      },
      { routeList }
    );
    const emptyRes = await findBestSegmentedRoute(
      {
        routeList,
        stopDayOffsets: [0, 0, 0],
        startIndex: 0,
        endIndex: 2,
        journeyDateIso: JOURNEY_DATE,
        trainModel: "760",
        tripNumber: "TEST EXPRESS (760)",
        parentDepartureDate: JOURNEY_DATE,
        signal: new AbortController().signal,
      },
      hEmpty.deps
    );
    expect(emptyRes.status).toBe("not_found");
    expect(hEmpty.calls).toEqual(["A->C", "B->C"]);
  });

  test("timing sequence: 1000ms normal gap, 2000ms retry on failure, then back to 1000ms", async () => {
    const routeList = ["A", "B", "C", "D"];
    const h = createHarness(
      {},
      {
        routeList,
        useDefaultTiming: true,
        customFetch: (from, to, attempt) => {
          // Pair 1 (A->D): fail once, succeed with 0 online on retry
          if (from === "A" && to === "D" && attempt === 0) {
            return { status: "transient_error", message: "timeout" };
          }
          // Pair 2 (C->D): fail once, succeed with 0 online on retry
          if (from === "C" && to === "D" && attempt === 0) {
            return { status: "transient_error", message: "502" };
          }
          // Pair 3 (B->D): succeed immediately with 0 online
          return {
            status: "ok",
            record: makeRecord(from, to, 0, 0),
            recommendations: [],
          };
        },
      }
    );

    const result = await findBestSegmentedRoute(
      {
        routeList,
        stopDayOffsets: [0, 0, 0, 0],
        startIndex: 0,
        endIndex: 3,
        journeyDateIso: JOURNEY_DATE,
        trainModel: "760",
        tripNumber: "TEST EXPRESS (760)",
        parentDepartureDate: JOURNEY_DATE,
        signal: new AbortController().signal,
      },
      h.deps
    );

    expect(result.status).toBe("not_found");
    expect(h.calls).toEqual(["A->D", "A->D", "C->D", "C->D", "B->D"]);
    expect(h.sleepCalls).toEqual([
      RETRY_CALL_DELAY_MS,
      NORMAL_CALL_DELAY_MS,
      RETRY_CALL_DELAY_MS,
      NORMAL_CALL_DELAY_MS,
    ]);
    expect(NORMAL_CALL_DELAY_MS).toBe(1000);
    expect(RETRY_CALL_DELAY_MS).toBe(2000);
  });

  test("transient error that fails twice is NOT cached as 0; 429 and 401 abort immediately with 0 retries", async () => {
    const routeList = ["A", "B", "C"];
    const hErr = createHarness(
      {},
      {
        routeList,
        customFetch: (from, to) => {
          if (from === "A" && to === "C") {
            return { status: "transient_error", message: "network down" };
          }
          return {
            status: "ok",
            record: makeRecord(from, to, 0, 0),
            recommendations: [],
          };
        },
      }
    );

    await findBestSegmentedRoute(
      {
        routeList,
        stopDayOffsets: [0, 0, 0],
        startIndex: 0,
        endIndex: 2,
        journeyDateIso: JOURNEY_DATE,
        trainModel: "760",
        tripNumber: "TEST EXPRESS (760)",
        parentDepartureDate: JOURNEY_DATE,
        signal: new AbortController().signal,
      },
      hErr.deps
    );

    expect(hErr.calls.filter((c) => c === "A->C").length).toBe(2);
    expect(hErr.cache.has("760|2026-12-28|a|c")).toBe(false);

    for (const fatalStatus of ["rate_limited", "auth_error"] as const) {
      const hFatal = createHarness(
        {},
        {
          routeList,
          customFetch: () => ({
            status: fatalStatus,
            httpStatus: fatalStatus === "rate_limited" ? 429 : 401,
            message: fatalStatus,
          }),
        }
      );

      const res = await findBestSegmentedRoute(
        {
          routeList,
          stopDayOffsets: [0, 0, 0],
          startIndex: 0,
          endIndex: 2,
          journeyDateIso: JOURNEY_DATE,
          trainModel: "760",
          tripNumber: "TEST EXPRESS (760)",
          parentDepartureDate: JOURNEY_DATE,
          signal: new AbortController().signal,
        },
        hFatal.deps
      );

      expect(res.status).toBe(fatalStatus);
      expect(hFatal.calls.length).toBe(1);
    }
  });

  test("AbortController Stop halts immediately and returns stopped with empty segments", async () => {
    const controller = new AbortController();
    const h = createHarness(
      { "A->K": { online: 0 } },
      {
        customFetch: (from, to) => {
          if (from === "A" && to === "K") {
            controller.abort();
          }
          return {
            status: "ok",
            record: makeRecord(from, to, 0, 0),
            recommendations: [],
          };
        },
      }
    );

    const res = await findBestSegmentedRoute(
      {
        routeList: h.routeList,
        stopDayOffsets: h.routeList.map(() => 0),
        startIndex: 0,
        endIndex: 10,
        journeyDateIso: JOURNEY_DATE,
        trainModel: "760",
        tripNumber: "TEST EXPRESS (760)",
        parentDepartureDate: JOURNEY_DATE,
        signal: controller.signal,
      },
      h.deps
    );

    expect(res.status).toBe("stopped");
    expect(res.segments).toEqual([]);
    expect(res.pathIndices).toEqual([]);
    expect(h.calls).toEqual(["A->K"]);
  });

  test("skips pairs beyond 10-day booking window without API calls or caching", async () => {
    const routeList = ["A", "B", "C"];
    const h = createHarness(
      {},
      {
        routeList,
        todayDhaka: "2026-12-27",
      }
    );

    const res = await findBestSegmentedRoute(
      {
        routeList,
        stopDayOffsets: [0, 1, 1], // B boards on 2027-01-07 (11 days ahead)
        startIndex: 0,
        endIndex: 2,
        journeyDateIso: "2027-01-06", // 10 days ahead (allowed)
        trainModel: "760",
        tripNumber: "TEST EXPRESS (760)",
        parentDepartureDate: "2027-01-06",
        signal: new AbortController().signal,
      },
      h.deps
    );

    expect(res.status).toBe("not_found");
    expect(h.calls).toEqual(["A->C"]); // B->C skipped!
    expect(res.notOnSaleStops.length).toBe(1);
    expect(res.notOnSaleStops[0].city).toBe("B");
    expect(h.cache.has("760|2027-01-06|b|c")).toBe(false);
  });

  test("seatCacheDb uses 10-minute TTL and 5-minute Force Refresh threshold", async () => {
    expect(CACHE_TTL_MS).toBe(10 * 60 * 1000);
    expect(RECOMMEND_FORCE_REFRESH_MS).toBe(5 * 60 * 1000);

    const store = new Map<string, string>();
    const prevWindow = (globalThis as Record<string, unknown>).window;
    (globalThis as Record<string, unknown>).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    };

    try {
      const t0 = 1_700_000_000_000;
      const rec = makeRecord("Dhaka", "Rajshahi", 5, 2, { fetchedAt: t0 });
      await upsertCachedSegments([rec], t0);

      const at9m59s = await getCachedSegment(
        "760",
        JOURNEY_DATE,
        "Dhaka",
        "Rajshahi",
        t0 + 9 * 60 * 1000 + 59 * 1000
      );
      expect(at9m59s).not.toBeNull();
      expect(at9m59s?.seats.length).toBe(1);

      const at10m01s = await getCachedSegment(
        "760",
        JOURNEY_DATE,
        "Dhaka",
        "Rajshahi",
        t0 + 10 * 60 * 1000 + 1000
      );
      expect(at10m01s).toBeNull();
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as Record<string, unknown>).window;
      } else {
        (globalThis as Record<string, unknown>).window = prevWindow;
      }
    }
  });
});

describe("routeSelection stale-route guard", () => {
  test("extractTrainModelNumber extracts digits inside parentheses or returns null", () => {
    expect(extractTrainModelNumber("PADMA EXPRESS (760)")).toBe("760");
    expect(extractTrainModelNumber("RAJSHAHI COMMUTER (58)")).toBe("58");
    expect(extractTrainModelNumber("UNKNOWN TRAIN")).toBeNull();
    expect(extractTrainModelNumber(null)).toBeNull();
  });

  test("isLoadedRouteMatchingSelection rejects mismatched train, mismatched date, or short routes", () => {
    const base = {
      userTrainModel: "760",
      userTrainName: "PADMA EXPRESS (760)",
      journeyDate: "2026-12-28",
      routeList: ["Rajshahi", "Abdulpur", "Dhaka"],
      loadedRouteTrainModel: "760",
      loadedRouteTrainName: "PADMA EXPRESS (760)",
      loadedRouteDate: "2026-12-28",
    };

    expect(isLoadedRouteMatchingSelection(base)).toBe(true);

    // User selects a different train without reloading its route
    expect(
      isLoadedRouteMatchingSelection({
        ...base,
        userTrainModel: "754",
        userTrainName: "SILKCITY EXPRESS (754)",
      })
    ).toBe(false);

    // User changes journey date without reloading the route
    expect(
      isLoadedRouteMatchingSelection({
        ...base,
        journeyDate: "2026-12-29",
      })
    ).toBe(false);

    // Route has not been loaded yet
    expect(
      isLoadedRouteMatchingSelection({
        ...base,
        routeList: [],
        loadedRouteTrainModel: null,
        loadedRouteTrainName: null,
        loadedRouteDate: null,
      })
    ).toBe(false);

    // Malformed 1-stop route is rejected
    expect(
      isLoadedRouteMatchingSelection({
        ...base,
        routeList: ["Rajshahi"],
      })
    ).toBe(false);
  });

  test("store transitions reset stale routes, abort in-flight requests, and sync date clearing", () => {
    // Seed initial loaded state for Train A on 2026-12-28
    useAuthorizationStore.setState({
      token: "tok",
      ssdk: "key",
      uudid: "dev",
    });
    useJourneyStore.setState({
      journeyDate: "2026-12-28",
      formattedJourneyDate: "28-Dec-2026",
      originStation: "Rajshahi",
      destinationStation: "Dhaka",
    });

    const routeAbort = new AbortController();
    const searchAbort = new AbortController();
    useTrainStore.setState({
      userTrainName: "PADMA EXPRESS (760)",
      userTrainModel: "760",
      routeList: ["Rajshahi", "Abdulpur", "Dhaka"],
      stopDayOffsets: [0, 0, 0],
      loadedRouteTrainModel: "760",
      loadedRouteTrainName: "PADMA EXPRESS (760)",
      loadedRouteDate: "2026-12-28",
      routeAbortController: routeAbort,
      userTrainList: ["PADMA EXPRESS (760)", "SILKCITY EXPRESS (754)"],
      hasTrainBeenSearchedOnce: true,
    });
    useRouteSearchStore.setState({
      startStation: "Rajshahi",
      endStation: "Dhaka",
      isSearching: true,
      abortController: searchAbort,
      activeRunId: 5,
    });

    // 1. Switching to Train B immediately wipes Train A's route & aborts active search
    useTrainStore.getState().setUserTrainName("SILKCITY EXPRESS (754)");
    expect(useTrainStore.getState().userTrainModel).toBe("754");
    expect(useTrainStore.getState().routeList).toEqual([]);
    expect(useTrainStore.getState().loadedRouteTrainModel).toBeNull();
    expect(routeAbort.signal.aborted).toBe(true);
    expect(searchAbort.signal.aborted).toBe(true);
    expect(useRouteSearchStore.getState().isSearching).toBe(false);
    expect(useRouteSearchStore.getState().startStation).toBeNull();
    expect(useRouteSearchStore.getState().endStation).toBeNull();

    // 2. Changing start/end stops mid-search aborts active search immediately
    useTrainStore.setState({
      routeList: ["Rajshahi", "Abdulpur", "Dhaka"],
      loadedRouteTrainModel: "754",
      loadedRouteTrainName: "SILKCITY EXPRESS (754)",
      loadedRouteDate: "2026-12-28",
    });
    const stopChangeAbort = new AbortController();
    useRouteSearchStore.setState({
      startStation: "Rajshahi",
      endStation: "Dhaka",
      isSearching: true,
      abortController: stopChangeAbort,
      activeRunId: 10,
    });
    useRouteSearchStore.getState().setStartStation("Abdulpur");
    expect(stopChangeAbort.signal.aborted).toBe(true);
    expect(useRouteSearchStore.getState().isSearching).toBe(false);
    expect(useRouteSearchStore.getState().activeRunId).toBe(11);
    expect(useRouteSearchStore.getState().endStation).toBe("Dhaka");

    const endChangeAbort = new AbortController();
    useRouteSearchStore.setState({
      isSearching: true,
      abortController: endChangeAbort,
      activeRunId: 11,
    });
    useRouteSearchStore.getState().setEndStation("Dhaka");
    expect(endChangeAbort.signal.aborted).toBe(true);
    expect(useRouteSearchStore.getState().isSearching).toBe(false);
    expect(useRouteSearchStore.getState().activeRunId).toBe(12);

    // 3. Changing or clearing journey date clears selected train, route & train list
    //    while keeping ONLY originStation and destinationStation intact
    const listAbort = new AbortController();
    useJourneyStore.setState({
      journeyDate: "2027-01-03",
      formattedJourneyDate: "03-Jan-2027",
      originStation: "Dhaka",
      destinationStation: "Chattogram",
    });
    useTrainStore.setState({
      userTrainName: "SILKCITY EXPRESS (754)",
      userTrainModel: "754",
      routeList: ["Rajshahi", "Abdulpur", "Dhaka"],
      loadedRouteTrainModel: "754",
      loadedRouteTrainName: "SILKCITY EXPRESS (754)",
      loadedRouteDate: "2027-01-03",
      userTrainList: ["SILKCITY EXPRESS (754)", "PADMA EXPRESS (760)"],
      hasTrainBeenSearchedOnce: true,
      isTrainFetchingLoading: true,
      trainListAbortController: listAbort,
    });
    useJourneyStore.getState().journeyDateGenerator({
      year: 2026,
      month: 12,
      day: 29,
    } as never);
    expect(useJourneyStore.getState().journeyDate).toBe("2026-12-29");
    expect(useJourneyStore.getState().originStation).toBe("Dhaka");
    expect(useJourneyStore.getState().destinationStation).toBe("Chattogram");
    expect(listAbort.signal.aborted).toBe(true);
    expect(useTrainStore.getState().userTrainName).toBeNull();
    expect(useTrainStore.getState().userTrainModel).toBeNull();
    expect(useTrainStore.getState().routeList).toEqual([]);
    expect(useTrainStore.getState().userTrainList).toEqual([]);
    expect(useTrainStore.getState().isTrainFetchingLoading).toBe(false);

    // Clearing journey date to null also clears store date cleanly
    useJourneyStore.getState().journeyDateGenerator(null);
    expect(useJourneyStore.getState().journeyDate).toBeNull();
    expect(useJourneyStore.getState().formattedJourneyDate).toBeNull();

    // 4. Changing corridor stations clears selected train, route & train list
    const corridorAbort = new AbortController();
    useTrainStore.setState({
      userTrainName: "PADMA EXPRESS (760)",
      userTrainModel: "760",
      routeList: ["Rajshahi", "Dhaka"],
      userTrainList: ["PADMA EXPRESS (760)"],
      hasTrainBeenSearchedOnce: true,
      isTrainFetchingLoading: true,
      trainListAbortController: corridorAbort,
    });
    useJourneyStore.getState().setOriginStation("Chattogram");
    expect(corridorAbort.signal.aborted).toBe(true);
    expect(useTrainStore.getState().userTrainName).toBeNull();
    expect(useTrainStore.getState().userTrainModel).toBeNull();
    expect(useTrainStore.getState().routeList).toEqual([]);
    expect(useTrainStore.getState().userTrainList).toEqual([]);
    expect(useTrainStore.getState().isTrainFetchingLoading).toBe(false);

    // 4b. Picking a train manually clears old corridor stations & Available Trains
    useJourneyStore.setState({
      originStation: "Dhaka",
      destinationStation: "Chattogram",
    });
    useTrainStore.setState({
      userTrainList: ["SUBORNA EXPRESS (702)", "TURNA (742)"],
      hasTrainBeenSearchedOnce: true,
    });
    useJourneyStore.getState().clearCorridorStations();
    useTrainStore.getState().clearDiscoveredTrains();
    useTrainStore.getState().setUserTrainName("PADMA EXPRESS (760)");
    expect(useJourneyStore.getState().originStation).toBeNull();
    expect(useJourneyStore.getState().destinationStation).toBeNull();
    expect(useTrainStore.getState().userTrainList).toEqual([]);
    expect(useTrainStore.getState().userTrainName).toBe("PADMA EXPRESS (760)");
    expect(useTrainStore.getState().userTrainModel).toBe("760");

    // 5. Clearing auth credentials aborts active search & Find Trains
    const authSearchAbort = new AbortController();
    const authListAbort = new AbortController();
    useRouteSearchStore.setState({
      isSearching: true,
      abortController: authSearchAbort,
    });
    useTrainStore.setState({
      isTrainFetchingLoading: true,
      trainListAbortController: authListAbort,
    });
    useAuthorizationStore.getState().resetAuthData();
    expect(authSearchAbort.signal.aborted).toBe(true);
    expect(authListAbort.signal.aborted).toBe(true);
    expect(useRouteSearchStore.getState().isSearching).toBe(false);
    expect(useTrainStore.getState().isTrainFetchingLoading).toBe(false);

    // 6. Double-click guard in startSearch ignores a second call while already searching
    const activeAbort = new AbortController();
    useRouteSearchStore.setState({
      isSearching: true,
      abortController: activeAbort,
      activeRunId: 99,
    });
    void useRouteSearchStore.getState().startSearch();
    expect(useRouteSearchStore.getState().activeRunId).toBe(99);
    expect(activeAbort.signal.aborted).toBe(false);
    useRouteSearchStore.setState({
      isSearching: false,
      abortController: null,
    });
  });

  test("deep edge cases: soft-error 200 not cached, off-day detection, timetable typo tolerance, underscore normalization", async () => {
    // 1. Underscore vs space normalization (cache + dropdown filters)
    expect(normalizeCity("Biman_Bandar")).toBe("biman bandar");
    expect(normalizeCity("Biman  Bandar")).toBe("biman bandar");
    expect(normalizeCity("Ishwardi_Bypass")).toBe(
      normalizeCity("Ishwardi bypass")
    );
    expect(AUTOCOMPLETE_DEFAULT_FILTER("Biman_Bandar", "biman bandar")).toBe(
      true
    );
    expect(
      AUTOCOMPLETE_STATION_FILTER("Dhaka_Cantonment", "dhaka cantonment")
    ).toBe(true);
    expect(AUTOCOMPLETE_DEFAULT_FILTER("▲ Start (256)", "zzz")).toBe(true);
    expect(AUTOCOMPLETE_DEFAULT_FILTER("▼ End", "zzz")).toBe(true);

    // 2. Timetable 1–5 min backwards typo does NOT falsely add +1 day
    const typoStops = [
      { arrival_time: null, departure_time: "04:00 pm BST" },
      { arrival_time: "06:00 pm BST", departure_time: "05:59 pm BST" }, // 1-min typo
      { arrival_time: "09:15 pm BST", departure_time: null },
    ];
    expect(computeDayOffsets(typoStops)).toEqual([0, 0, 0]);

    // Real midnight crossing still increments +1 day
    const overnightStops = [
      { arrival_time: null, departure_time: "11:20 pm BST" },
      { arrival_time: "12:05 am BST", departure_time: "12:07 am BST" },
      { arrival_time: "04:40 am BST", departure_time: null },
    ];
    expect(computeDayOffsets(overnightStops)).toEqual([0, 1, 1]);

    // 3. Off-day detection against parentDepartureDate weekday
    const padmaDays = ["Fri", "Sat", "Sun", "Mon", "Wed", "Thu"];
    expect(getWeekdayShort("2026-12-28")).toBe("Mon");
    expect(getWeekdayShort("2026-12-29")).toBe("Tue");
    expect(isParentDateOffDay("2026-12-28", padmaDays)).toBe(false);
    expect(isParentDateOffDay("2026-12-29", padmaDays)).toBe(true);
    expect(isParentDateOffDay("2026-12-29", [])).toBe(false);

    // 4. Soft-error HTTP 200 payload (missing data.trains array) is NEVER cached as 0
    const store = new Map<string, string>();
    const prevWindow = (globalThis as Record<string, unknown>).window;
    (globalThis as Record<string, unknown>).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    };

    try {
      const target = {
        trainModel: "760",
        tripNumber: "PADMA EXPRESS (760)",
        parentDepartureDate: "2026-12-28",
      };
      const softErr1 = await parseAndCacheTripsPayload(
        { data: null, error: { messages: ["Session expired"] } },
        "Rajshahi",
        "Dhaka",
        "2026-12-28",
        target
      );
      expect(softErr1.targetRecord).toBeNull();
      expect(softErr1.allRecords).toEqual([]);

      const softErr2 = await parseAndCacheTripsPayload(
        { message: "Too many requests" },
        "Rajshahi",
        "Dhaka",
        "2026-12-28",
        target
      );
      expect(softErr2.targetRecord).toBeNull();

      // Verify nothing was poisoned into cache
      const cached = await getCachedSegment(
        "760",
        "2026-12-28",
        "Rajshahi",
        "Dhaka"
      );
      expect(cached).toBeNull();
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as Record<string, unknown>).window;
      } else {
        (globalThis as Record<string, unknown>).window = prevWindow;
      }
    }
  });
});
