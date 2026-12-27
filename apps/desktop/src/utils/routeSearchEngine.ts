import { SeatType } from "@/interface/store/SeatTypeInterface";
import {
  bookingOpensOnDate,
  isIsoDateBeyondBookingWindow,
  stopBoardingIsoDate,
} from "./journeyDates";
import {
  CachedSegmentRecord,
  RecommendationHint,
  normalizeCity,
} from "./seatCacheDb";

export const MAX_SEGMENTS = 4;
export const NORMAL_CALL_DELAY_MS = 1000;
export const RETRY_CALL_DELAY_MS = 2000;

export const totalSeatCount = (seat: SeatType): number =>
  Math.max(0, seat.seat_counts?.online ?? 0) +
  Math.max(0, seat.seat_counts?.offline ?? 0);

export const hasAvailableSeats = (seats: SeatType[]): boolean =>
  seats.some((s) => totalSeatCount(s) > 0);

export const getAvailableSeats = (seats: SeatType[]): SeatType[] =>
  seats.filter((s) => totalSeatCount(s) > 0);

export type EdgeStatus =
  | "available"
  | "empty"
  | "not_on_sale"
  | "error";

export interface CheckedEdge {
  fromIndex: number;
  toIndex: number;
  fromCity: string;
  toCity: string;
  boardingDate: string; // YYYY-MM-DD
  status: EdgeStatus;
  fromCache: boolean;
  opensOn?: string;
  seats: SeatType[];
  availableSeatTotal: number;
  departureDateTime: string | null;
  arrivalDateTime: string | null;
  travelTime: string | null;
  fetchedAt: number | null;
}

export interface RouteSegmentResult {
  fromIndex: number;
  toIndex: number;
  fromCity: string;
  toCity: string;
  boardingDate: string; // YYYY-MM-DD
  departureDateTime: string | null;
  arrivalDateTime: string | null;
  travelTime: string | null;
  seats: SeatType[]; // full seat_types with online & offline kept separate
  fromCache: boolean;
  fetchedAt: number | null;
}

export interface NotOnSaleStopInfo {
  stopIndex: number;
  city: string;
  boardingDate: string; // YYYY-MM-DD
  opensOn: string; // DD-Mon-YYYY
}

export interface SearchProgress {
  phase: 1 | 2 | 3 | 4;
  maxPhases: number;
  currentFrom: string;
  currentTo: string;
  apiCalls: number;
  cacheHits: number;
  deadStopCount: number;
  message: string;
}

export type SearchOutcomeStatus =
  | "found"
  | "not_found"
  | "stopped"
  | "auth_error"
  | "rate_limited";

export interface RouteSearchResult {
  status: SearchOutcomeStatus;
  segments: RouteSegmentResult[];
  pathIndices: number[];
  checkedEdges: CheckedEdge[];
  deadStopIndices: number[];
  notOnSaleStops: NotOnSaleStopInfo[];
  apiCalls: number;
  cacheHits: number;
  oldestCacheTimestamp: number | null;
  errorMessage?: string;
}

export type PairFetchOutcome =
  | {
      status: "ok";
      record: CachedSegmentRecord;
      recommendations: RecommendationHint[];
    }
  | { status: "auth_error"; httpStatus: number; message: string }
  | { status: "rate_limited"; httpStatus: number; message: string }
  | { status: "transient_error"; message: string }
  | { status: "aborted" };

export interface RouteSearchDependencies {
  getCache: (
    trainModel: string,
    parentDepartureDate: string,
    fromCity: string,
    toCity: string
  ) => Promise<CachedSegmentRecord | null>;
  fetchPair: (params: {
    fromCity: string;
    toCity: string;
    boardingIso: string;
    trainModel: string;
    tripNumber: string;
    parentDepartureDate: string;
    signal: AbortSignal;
  }) => Promise<PairFetchOutcome>;
  sleep?: (ms: number, signal: AbortSignal) => Promise<void>;
  humanPauseMs?: () => number;
  retryDelayMs?: number;
  todayDhaka?: string;
}

export interface RouteSearchInput {
  routeList: string[];
  stopDayOffsets: number[] | null;
  startIndex: number;
  endIndex: number;
  journeyDateIso: string; // YYYY-MM-DD (at startIndex)
  trainModel: string;
  tripNumber: string;
  parentDepartureDate: string; // YYYY-MM-DD
  forceRefresh?: boolean;
  initialRecommendations?: RecommendationHint[];
  signal: AbortSignal;
  onProgress?: (progress: SearchProgress) => void;
}

class StoppedSignal extends Error {
  constructor() {
    super("Search stopped");
    this.name = "StoppedSignal";
  }
}

const defaultHumanPauseMs = (): number => NORMAL_CALL_DELAY_MS;

const defaultSleep = (ms: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new StoppedSignal());
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new StoppedSignal());
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });

const edgeKey = (i: number, j: number): string => `${i}-${j}`;

const sumAvailableSeats = (seats: SeatType[]): number =>
  seats.reduce((acc, s) => acc + totalSeatCount(s), 0);

const buildSegmentFromEdge = (edge: CheckedEdge): RouteSegmentResult => ({
  fromIndex: edge.fromIndex,
  toIndex: edge.toIndex,
  fromCity: edge.fromCity,
  toCity: edge.toCity,
  boardingDate: edge.boardingDate,
  departureDateTime: edge.departureDateTime,
  arrivalDateTime: edge.arrivalDateTime,
  travelTime: edge.travelTime,
  seats: edge.seats,
  fromCache: edge.fromCache,
  fetchedAt: edge.fetchedAt,
});

const collectNotOnSaleStops = (
  checkedEdges: CheckedEdge[]
): NotOnSaleStopInfo[] => {
  const byStop = new Map<number, NotOnSaleStopInfo>();
  for (const e of checkedEdges) {
    if (e.status === "not_on_sale" && e.opensOn && !byStop.has(e.fromIndex)) {
      byStop.set(e.fromIndex, {
        stopIndex: e.fromIndex,
        city: e.fromCity,
        boardingDate: e.boardingDate,
        opensOn: e.opensOn,
      });
    }
  }
  return Array.from(byStop.values()).sort((a, b) => a.stopIndex - b.stopIndex);
};

export async function findBestSegmentedRoute(
  input: RouteSearchInput,
  deps: RouteSearchDependencies
): Promise<RouteSearchResult> {
  const {
    routeList,
    stopDayOffsets,
    startIndex,
    endIndex,
    journeyDateIso,
    trainModel,
    tripNumber,
    parentDepartureDate,
    forceRefresh = false,
    initialRecommendations = [],
    signal,
    onProgress,
  } = input;

  const sleepFn = deps.sleep ?? defaultSleep;
  const pauseFn = deps.humanPauseMs ?? defaultHumanPauseMs;
  const retryDelayMs = deps.retryDelayMs ?? RETRY_CALL_DELAY_MS;

  if (
    startIndex < 0 ||
    endIndex >= routeList.length ||
    startIndex >= endIndex
  ) {
    return {
      status: "not_found",
      segments: [],
      pathIndices: [],
      checkedEdges: [],
      deadStopIndices: [],
      notOnSaleStops: [],
      apiCalls: 0,
      cacheHits: 0,
      oldestCacheTimestamp: null,
    };
  }

  const sessionEdges = new Map<string, CheckedEdge>();
  const dead = new Set<number>();
  const discoveredRecs: RecommendationHint[] = [...initialRecommendations];
  let apiCalls = 0;
  let cacheHits = 0;
  let hasMadeLiveCall = false;
  let oldestCacheTimestamp: number | null = null;

  const emitProgress = (
    phase: 1 | 2 | 3 | 4,
    fromCity: string,
    toCity: string,
    message: string
  ) => {
    onProgress?.({
      phase,
      maxPhases: MAX_SEGMENTS,
      currentFrom: fromCity,
      currentTo: toCity,
      apiCalls,
      cacheHits,
      deadStopCount: dead.size,
      message,
    });
  };

  const makeAbortableSleep = async (ms: number) => {
    if (signal.aborted) throw new StoppedSignal();
    try {
      await sleepFn(ms, signal);
    } catch {
      if (signal.aborted) throw new StoppedSignal();
      throw new StoppedSignal();
    }
    if (signal.aborted) throw new StoppedSignal();
  };

  const buildResult = (
    status: SearchOutcomeStatus,
    pathIndices: number[],
    errorMessage?: string
  ): RouteSearchResult => {
    if (status === "stopped") {
      return {
        status: "stopped",
        segments: [],
        pathIndices: [],
        checkedEdges: [],
        deadStopIndices: [],
        notOnSaleStops: [],
        apiCalls,
        cacheHits,
        oldestCacheTimestamp,
      };
    }

    const segments: RouteSegmentResult[] = [];
    for (let k = 0; k < pathIndices.length - 1; k++) {
      const e = sessionEdges.get(edgeKey(pathIndices[k], pathIndices[k + 1]));
      if (e) segments.push(buildSegmentFromEdge(e));
    }

    const checkedEdges = Array.from(sessionEdges.values());
    return {
      status,
      segments,
      pathIndices,
      checkedEdges,
      deadStopIndices: Array.from(dead).sort((a, b) => a - b),
      notOnSaleStops: collectNotOnSaleStops(checkedEdges),
      apiCalls,
      cacheHits,
      oldestCacheTimestamp,
      errorMessage,
    };
  };

  const recomputeDeadSuffix = () => {
    for (let u = endIndex - 1; u > startIndex; u--) {
      if (dead.has(u)) continue;
      // Only consider `u` dead if every stop strictly right of `u` (before endIndex) is already dead.
      let allRightDead = true;
      for (let v = u + 1; v < endIndex; v++) {
        if (!dead.has(v)) {
          allRightDead = false;
          break;
        }
      }
      if (!allRightDead) break;
      const tail = sessionEdges.get(edgeKey(u, endIndex));
      if (tail && (tail.status === "empty" || tail.status === "not_on_sale")) {
        dead.add(u);
      } else {
        break;
      }
    }
  };

  const checkEdge = async (
    i: number,
    j: number,
    phase: 1 | 2 | 3 | 4
  ): Promise<{ edge: CheckedEdge; fatal?: RouteSearchResult }> => {
    if (signal.aborted) throw new StoppedSignal();

    const key = edgeKey(i, j);
    const existing = sessionEdges.get(key);
    if (existing) {
      return { edge: existing };
    }

    const fromCity = routeList[i];
    const toCity = routeList[j];
    const boardingIso = stopBoardingIsoDate(
      journeyDateIso,
      stopDayOffsets,
      i,
      startIndex
    );

    // Never call API or cache for dates beyond the booking window.
    if (isIsoDateBeyondBookingWindow(boardingIso, deps.todayDhaka)) {
      const edge: CheckedEdge = {
        fromIndex: i,
        toIndex: j,
        fromCity,
        toCity,
        boardingDate: boardingIso,
        status: "not_on_sale",
        fromCache: false,
        opensOn: bookingOpensOnDate(boardingIso),
        seats: [],
        availableSeatTotal: 0,
        departureDateTime: null,
        arrivalDateTime: null,
        travelTime: null,
        fetchedAt: null,
      };
      sessionEdges.set(key, edge);
      emitProgress(
        phase,
        fromCity,
        toCity,
        `${fromCity} → ${toCity} is not on sale yet (opens ${edge.opensOn}).`
      );
      return { edge };
    }

    if (!forceRefresh) {
      const cached = await deps.getCache(
        trainModel,
        parentDepartureDate,
        fromCity,
        toCity
      );
      if (signal.aborted) throw new StoppedSignal();
      if (cached) {
        cacheHits++;
        if (
          oldestCacheTimestamp === null ||
          cached.fetchedAt < oldestCacheTimestamp
        ) {
          oldestCacheTimestamp = cached.fetchedAt;
        }
        const available = hasAvailableSeats(cached.seats);
        const edge: CheckedEdge = {
          fromIndex: i,
          toIndex: j,
          fromCity,
          toCity,
          boardingDate: cached.boardingDate || boardingIso,
          status: available ? "available" : "empty",
          fromCache: true,
          seats: cached.seats,
          availableSeatTotal: sumAvailableSeats(cached.seats),
          departureDateTime: cached.departureDateTime,
          arrivalDateTime: cached.arrivalDateTime,
          travelTime: cached.travelTime,
          fetchedAt: cached.fetchedAt,
        };
        sessionEdges.set(key, edge);
        emitProgress(
          phase,
          fromCity,
          toCity,
          `Cache hit: ${fromCity} → ${toCity} (${available ? `${edge.availableSeatTotal} seats` : "0 seats"})`
        );
        return { edge };
      }
    }

    if (hasMadeLiveCall) {
      emitProgress(
        phase,
        fromCity,
        toCity,
        `Waiting briefly before checking ${fromCity} → ${toCity}...`
      );
      await makeAbortableSleep(pauseFn());
    }

    for (let attempt = 0; attempt < 2; attempt++) {
      if (signal.aborted) throw new StoppedSignal();

      emitProgress(
        phase,
        fromCity,
        toCity,
        attempt === 0
          ? `Checking ${fromCity} → ${toCity}...`
          : `Retrying ${fromCity} → ${toCity} (attempt 2/2)...`
      );

      const outcome = await deps.fetchPair({
        fromCity,
        toCity,
        boardingIso,
        trainModel,
        tripNumber,
        parentDepartureDate,
        signal,
      });

      if (signal.aborted || outcome.status === "aborted") {
        throw new StoppedSignal();
      }

      if (outcome.status === "auth_error" || outcome.status === "rate_limited") {
        hasMadeLiveCall = true;
        apiCalls++;
        return {
          edge: {
            fromIndex: i,
            toIndex: j,
            fromCity,
            toCity,
            boardingDate: boardingIso,
            status: "error",
            fromCache: false,
            seats: [],
            availableSeatTotal: 0,
            departureDateTime: null,
            arrivalDateTime: null,
            travelTime: null,
            fetchedAt: null,
          },
          fatal: buildResult(outcome.status, [], outcome.message),
        };
      }

      hasMadeLiveCall = true;
      apiCalls++;

      if (outcome.status === "ok") {
        if (outcome.recommendations.length > 0) {
          discoveredRecs.push(...outcome.recommendations);
        }
        const { record } = outcome;
        const available = hasAvailableSeats(record.seats);
        const edge: CheckedEdge = {
          fromIndex: i,
          toIndex: j,
          fromCity,
          toCity,
          boardingDate: record.boardingDate || boardingIso,
          status: available ? "available" : "empty",
          fromCache: false,
          seats: record.seats,
          availableSeatTotal: sumAvailableSeats(record.seats),
          departureDateTime: record.departureDateTime,
          arrivalDateTime: record.arrivalDateTime,
          travelTime: record.travelTime,
          fetchedAt: record.fetchedAt,
        };
        sessionEdges.set(key, edge);
        emitProgress(
          phase,
          fromCity,
          toCity,
          `${fromCity} → ${toCity}: ${available ? `${edge.availableSeatTotal} seats` : "0 seats"}`
        );
        return { edge };
      }

      // Transient error: retry once after retryDelayMs; never cache 0.
      if (attempt === 0) {
        emitProgress(
          phase,
          fromCity,
          toCity,
          `Retrying ${fromCity} → ${toCity} in ${Math.round(retryDelayMs / 1000)}s...`
        );
        await makeAbortableSleep(retryDelayMs);
      }
    }

    const failedEdge: CheckedEdge = {
      fromIndex: i,
      toIndex: j,
      fromCity,
      toCity,
      boardingDate: boardingIso,
      status: "error",
      fromCache: false,
      seats: [],
      availableSeatTotal: 0,
      departureDateTime: null,
      arrivalDateTime: null,
      travelTime: null,
      fetchedAt: null,
    };
    sessionEdges.set(key, failedEdge);
    return { edge: failedEdge };
  };

  const getRecommendedMidpoints = (): number[] => {
    const startNorm = normalizeCity(routeList[startIndex]);
    const endNorm = normalizeCity(routeList[endIndex]);
    const cityToIndex = new Map<string, number>();
    for (let idx = startIndex + 1; idx < endIndex; idx++) {
      cityToIndex.set(normalizeCity(routeList[idx]), idx);
    }

    const matched = new Set<number>();
    for (const rec of discoveredRecs) {
      const o = normalizeCity(rec.origin);
      const d = normalizeCity(rec.destination);
      if (d === endNorm && cityToIndex.has(o)) {
        matched.add(cityToIndex.get(o)!);
      } else if (o === startNorm && cityToIndex.has(d)) {
        matched.add(cityToIndex.get(d)!);
      }
    }
    return Array.from(matched).sort((a, b) => b - a);
  };

  try {
    // Phase 1: Direct route (1 ticket)
    const direct = await checkEdge(startIndex, endIndex, 1);
    if (direct.fatal) return direct.fatal;
    if (direct.edge.status === "available") {
      return buildResult("found", [startIndex, endIndex]);
    }
    if (endIndex === startIndex + 1) {
      return buildResult("not_found", []);
    }

    // Phase 2: 2-ticket routes (A -> m -> K), tail-first with recommendation hints first
    const recommendedMids = getRecommendedMidpoints();
    const recSet = new Set(recommendedMids);
    const orderedMids: number[] = [...recommendedMids];
    for (let m = endIndex - 1; m > startIndex; m--) {
      if (!recSet.has(m)) orderedMids.push(m);
    }

    const L1Set = new Set<number>();
    for (const m of orderedMids) {
      if (dead.has(m)) continue;
      const tail = await checkEdge(m, endIndex, 2);
      if (tail.fatal) return tail.fatal;
      recomputeDeadSuffix();

      if (tail.edge.status === "available") {
        L1Set.add(m);
        const head = await checkEdge(startIndex, m, 2);
        if (head.fatal) return head.fatal;
        if (head.edge.status === "available") {
          return buildResult("found", [startIndex, m, endIndex]);
        }
      }
    }

    const L1 = Array.from(L1Set).sort((a, b) => b - a);
    if (L1.length === 0 || L1[0] <= startIndex + 1) {
      return buildResult("not_found", []);
    }

    // Phase 3: 3-ticket routes (A -> m1 -> y -> K)
    const maxL1 = L1[0];
    const S1Set = new Set<number>();
    for (let m1 = maxL1 - 1; m1 > startIndex; m1--) {
      if (dead.has(m1) || L1Set.has(m1)) continue;
      const head = await checkEdge(startIndex, m1, 3);
      if (head.fatal) return head.fatal;
      if (head.edge.status !== "available") continue;

      S1Set.add(m1);
      for (const y of L1) {
        if (y <= m1) continue;
        const mid = await checkEdge(m1, y, 3);
        if (mid.fatal) return mid.fatal;
        if (mid.edge.status === "available") {
          return buildResult("found", [startIndex, m1, y, endIndex]);
        }
      }
    }

    const S1 = Array.from(S1Set).sort((a, b) => b - a);
    if (S1.length === 0 || maxL1 - S1[S1.length - 1] <= 1) {
      return buildResult("not_found", []);
    }

    // Phase 4: 4-ticket routes (A -> m1 -> m2 -> y -> K), m2 outside S1 ∪ L1 ∪ dead
    const minS1 = S1[S1.length - 1];
    for (let m2 = maxL1 - 1; m2 > minS1; m2--) {
      if (dead.has(m2) || S1Set.has(m2) || L1Set.has(m2)) continue;

      let matchedY: number | null = null;
      for (const y of L1) {
        if (y <= m2) continue;
        const tail = await checkEdge(m2, y, 4);
        if (tail.fatal) return tail.fatal;
        if (tail.edge.status === "available") {
          matchedY = y;
          break;
        }
      }
      if (matchedY === null) continue;

      for (const m1 of S1) {
        if (m1 >= m2) continue;
        const leg = await checkEdge(m1, m2, 4);
        if (leg.fatal) return leg.fatal;
        if (leg.edge.status === "available") {
          return buildResult("found", [startIndex, m1, m2, matchedY, endIndex]);
        }
      }
    }

    return buildResult("not_found", []);
  } catch (err) {
    if (err instanceof StoppedSignal || signal.aborted) {
      return buildResult("stopped", []);
    }
    throw err;
  }
}
