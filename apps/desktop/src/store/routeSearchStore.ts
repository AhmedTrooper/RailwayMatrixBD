import { create } from "zustand";
import { addToast } from "@heroui/react";
import { appFetch as fetch, railwayAuthHeaders } from "@/utils/http";
import {
  expectedParentDepartureDate,
  isoToRailwayDate,
} from "@/utils/journeyDates";
import {
  getCachedSegment,
  normalizeCity,
  parseAndCacheTripsPayload,
} from "@/utils/seatCacheDb";
import {
  PairFetchOutcome,
  RouteSearchResult,
  SearchProgress,
  findBestSegmentedRoute,
} from "@/utils/routeSearchEngine";
import { isLoadedRouteMatchingSelection } from "@/utils/routeSelection";
import { useAuthorizationStore } from "./AuthorizationStore";
import { useJourneyStore } from "./journeyStore";
import { useTrainStore } from "./trainStore";

const makeStoppedResult = (): RouteSearchResult => ({
  status: "stopped",
  segments: [],
  pathIndices: [],
  checkedEdges: [],
  deadStopIndices: [],
  notOnSaleStops: [],
  apiCalls: 0,
  cacheHits: 0,
  oldestCacheTimestamp: null,
});

interface RouteSearchStore {
  startStation: string | null;
  endStation: string | null;
  isSearching: boolean;
  progress: SearchProgress | null;
  result: RouteSearchResult | null;
  activeRunId: number;
  abortController: AbortController | null;
  setStartStation: (station: string | null) => void;
  setEndStation: (station: string | null) => void;
  syncFromLoadedRoute: (routeList: string[]) => void;
  resetSearch: () => void;
  stopSearch: () => void;
  startSearch: (options?: { forceRefresh?: boolean }) => Promise<void>;
}

const findCityIndex = (routeList: string[], city: string | null): number => {
  if (!city) return -1;
  const target = normalizeCity(city);
  return routeList.findIndex((stop) => normalizeCity(stop) === target);
};

export const useRouteSearchStore = create<RouteSearchStore>((set, get) => ({
  startStation: null,
  endStation: null,
  isSearching: false,
  progress: null,
  result: null,
  activeRunId: 0,
  abortController: null,

  setStartStation: (station: string | null) => {
    const prevController = get().abortController;
    if (prevController) {
      prevController.abort();
    }
    const routeList = useTrainStore.getState().routeList;
    const { endStation } = get();
    const startIdx = findCityIndex(routeList, station);
    const endIdx = findCityIndex(routeList, endStation);

    const nextEnd =
      startIdx !== -1 && endIdx !== -1 && endIdx > startIdx
        ? endStation
        : null;

    set((state) => ({
      activeRunId: state.activeRunId + 1,
      abortController: null,
      isSearching: false,
      progress: null,
      startStation: station,
      endStation: nextEnd,
      result: null,
    }));
  },

  setEndStation: (station: string | null) => {
    const prevController = get().abortController;
    if (prevController) {
      prevController.abort();
    }
    set((state) => ({
      activeRunId: state.activeRunId + 1,
      abortController: null,
      isSearching: false,
      progress: null,
      endStation: station,
      result: null,
    }));
  },

  syncFromLoadedRoute: (routeList: string[]) => {
    const prevController = get().abortController;
    if (prevController) {
      prevController.abort();
    }

    const journeyStore = useJourneyStore.getState();
    const startIdx = findCityIndex(routeList, journeyStore.originStation);
    const endIdx = findCityIndex(routeList, journeyStore.destinationStation);

    let nextStart: string | null = null;
    let nextEnd: string | null = null;

    if (startIdx >= 0 && startIdx < routeList.length - 1) {
      nextStart = routeList[startIdx];
      if (endIdx > startIdx) {
        nextEnd = routeList[endIdx];
      }
    }

    set((state) => ({
      activeRunId: state.activeRunId + 1,
      abortController: null,
      isSearching: false,
      progress: null,
      result: null,
      startStation: nextStart,
      endStation: nextEnd,
    }));
  },

  resetSearch: () => {
    const prevController = get().abortController;
    if (prevController) {
      prevController.abort();
    }
    set((state) => ({
      activeRunId: state.activeRunId + 1,
      abortController: null,
      isSearching: false,
      progress: null,
      result: null,
      startStation: null,
      endStation: null,
    }));
  },

  stopSearch: () => {
    const { abortController, activeRunId } = get();
    if (abortController) {
      abortController.abort();
    }
    set({
      activeRunId: activeRunId + 1,
      abortController: null,
      isSearching: false,
      progress: null,
      result: makeStoppedResult(),
    });
    addToast({
      title: "Search stopped",
      description: "No further API requests will be sent.",
      color: "warning",
      timeout: 2500,
    });
  },

  startSearch: async (options) => {
    if (get().isSearching) return;
    const forceRefresh = Boolean(options?.forceRefresh);
    const authStore = useAuthorizationStore.getState();
    const trainStore = useTrainStore.getState();
    const journeyStore = useJourneyStore.getState();

    if (!(authStore.token && authStore.ssdk && authStore.uudid)) {
      addToast({
        title: "Authorization required",
        description: "Set Token, SSDK, and UUDID before searching.",
        color: "danger",
        timeout: 4000,
      });
      return;
    }

    const {
      userTrainName,
      userTrainModel,
      routeList,
      stopDayOffsets,
      loadedRouteTrainModel,
      loadedRouteTrainName,
      loadedRouteDate,
    } = trainStore;
    const journeyDate = journeyStore.journeyDate;
    const { startStation, endStation } = get();

    const hasMatchingRoute = isLoadedRouteMatchingSelection({
      userTrainModel,
      userTrainName,
      journeyDate,
      routeList,
      loadedRouteTrainModel,
      loadedRouteTrainName,
      loadedRouteDate,
    });

    if (!userTrainName || !userTrainModel || !journeyDate || !hasMatchingRoute) {
      addToast({
        title: "Load train route first",
        description:
          "Selected train or journey date changed. Click Load Train Route before searching tickets.",
        color: "warning",
        timeout: 3500,
      });
      return;
    }

    const startIndex = findCityIndex(routeList, startStation);
    const endIndex = findCityIndex(routeList, endStation);
    if (startIndex < 0 || endIndex < 0 || startIndex >= endIndex) {
      addToast({
        title: "Invalid station range",
        description:
          "Select a starting station and a later destination station.",
        color: "warning",
        timeout: 3000,
      });
      return;
    }

    const previousController = get().abortController;
    if (previousController) {
      previousController.abort();
    }

    const controller = new AbortController();
    const runId = get().activeRunId + 1;

    set({
      activeRunId: runId,
      abortController: controller,
      isSearching: true,
      progress: {
        phase: 1,
        maxPhases: 4,
        currentFrom: routeList[startIndex],
        currentTo: routeList[endIndex],
        apiCalls: 0,
        cacheHits: 0,
        deadStopCount: 0,
        message: "Preparing search...",
      },
      result: null,
    });

    const computedParentDate = expectedParentDepartureDate(
      journeyDate,
      stopDayOffsets,
      startIndex
    );
    const discoveredKey = `${userTrainModel.trim()}|${normalizeCity(routeList[startIndex])}|${journeyDate}`;
    const parentDepartureDate =
      trainStore.discoveredParentDates[discoveredKey] || computedParentDate;

    const fetchPair = async (params: {
      fromCity: string;
      toCity: string;
      boardingIso: string;
      trainModel: string;
      tripNumber: string;
      parentDepartureDate: string;
      signal: AbortSignal;
    }): Promise<PairFetchOutcome> => {
      const apiDate = isoToRailwayDate(params.boardingIso);
      const url = `https://railspaapi.shohoz.com/v1.0/web/bookings/search-trips-v2?from_city=${encodeURIComponent(params.fromCity)}&to_city=${encodeURIComponent(params.toCity)}&date_of_journey=${encodeURIComponent(apiDate)}&seat_class=SHULOV`;

      try {
        const res = await fetch(url, {
          headers: railwayAuthHeaders(useAuthorizationStore.getState()),
          signal: params.signal,
        });

        if (params.signal.aborted) {
          return { status: "aborted" };
        }

        if (res.status === 401 || res.status === 403) {
          return {
            status: "auth_error",
            httpStatus: res.status,
            message:
              "Authentication failed. Refresh Token, SSDK, and UUDID from eticket.railway.gov.bd and try again.",
          };
        }

        if (res.status === 429) {
          return {
            status: "rate_limited",
            httpStatus: res.status,
            message:
              "Railway rate-limited this request (HTTP 429). Search stopped immediately to protect your account.",
          };
        }

        if (res.status !== 200) {
          return {
            status: "transient_error",
            message: `${params.fromCity} → ${params.toCity} returned HTTP ${res.status}`,
          };
        }

        const json = await res.json();
        const parsed = await parseAndCacheTripsPayload(
          json,
          params.fromCity,
          params.toCity,
          params.boardingIso,
          {
            trainModel: params.trainModel,
            tripNumber: params.tripNumber,
            parentDepartureDate: params.parentDepartureDate,
          }
        );

        if (!parsed.targetRecord) {
          return {
            status: "transient_error",
            message: "Unable to parse response for target train.",
          };
        }

        return {
          status: "ok",
          record: parsed.targetRecord,
          recommendations: parsed.recommendations,
        };
      } catch (err) {
        if (params.signal.aborted) {
          return { status: "aborted" };
        }
        if (err instanceof DOMException && err.name === "AbortError") {
          return { status: "aborted" };
        }
        return {
          status: "transient_error",
          message:
            err instanceof Error ? err.message : "Network request failed",
        };
      }
    };

    try {
      const outcome = await findBestSegmentedRoute(
        {
          routeList,
          stopDayOffsets,
          startIndex,
          endIndex,
          journeyDateIso: journeyDate,
          trainModel: userTrainModel,
          tripNumber: userTrainName,
          parentDepartureDate,
          forceRefresh,
          initialRecommendations: trainStore.lastRecommendations,
          signal: controller.signal,
          onProgress: (progress) => {
            if (get().activeRunId === runId) {
              set({ progress });
            }
          },
        },
        {
          getCache: getCachedSegment,
          fetchPair,
        }
      );

      if (get().activeRunId !== runId) {
        return;
      }

      set({
        isSearching: false,
        progress: null,
        abortController: null,
        result: outcome,
      });

      if (outcome.status === "found") {
        addToast({
          title:
            outcome.segments.length === 1
              ? "Direct ticket found"
              : `${outcome.segments.length}-ticket route found`,
          description: `${outcome.apiCalls} API call(s), ${outcome.cacheHits} cache hit(s).`,
          color: "success",
          timeout: 3000,
        });
      } else if (outcome.status === "not_found") {
        addToast({
          title: "No route found",
          description: `Checked within max 4 tickets (${outcome.apiCalls} API call(s), ${outcome.cacheHits} cache hit(s)).`,
          color: "warning",
          timeout: 3500,
        });
      } else if (
        outcome.status === "auth_error" ||
        outcome.status === "rate_limited"
      ) {
        addToast({
          title: "Stopped to protect account",
          description: outcome.errorMessage,
          color: "danger",
          timeout: 6000,
        });
      }
    } catch {
      if (get().activeRunId !== runId) {
        return;
      }
      set({
        isSearching: false,
        progress: null,
        abortController: null,
        result: makeStoppedResult(),
      });
    }
  },
}));

// If credentials are cleared or incomplete while a search is running, abort immediately
// so no unauthenticated requests are sent.
useAuthorizationStore.subscribe((state) => {
  const hasAuth = Boolean(state.token && state.ssdk && state.uudid);
  if (!hasAuth) {
    const search = useRouteSearchStore.getState();
    if (search.isSearching || search.abortController) {
      if (search.abortController) {
        search.abortController.abort();
      }
      useRouteSearchStore.setState((prev) => ({
        activeRunId: prev.activeRunId + 1,
        abortController: null,
        isSearching: false,
        progress: null,
        result: makeStoppedResult(),
      }));
    }
  }
});
