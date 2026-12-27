import {
  UserTrainRouteInformation,
  UserTrainRouteInformationList,
} from "@/interface/userTrainRouteInformation";
import { create } from "zustand";
import { useJourneyStore } from "./journeyStore";
import { appFetch as fetch, railwayAuthHeaders } from "@/utils/http";
import { addToast } from "@heroui/react";
import { isEmpty } from "lodash";
import { TrainInformation } from "@/interface/TrainInfo";
import { useAuthorizationStore } from "./AuthorizationStore";
import { computeDayOffsets } from "@/utils/journeyDates";
import {
  RecommendationHint,
  normalizeCity,
  parseAndCacheTripsPayload,
} from "@/utils/seatCacheDb";
import { extractTrainModelNumber } from "@/utils/routeSelection";
import { useRouteSearchStore } from "./routeSearchStore";

type UserTrainStore = {
  userTrainList: string[];
  routeList: string[];
  // Days after stop 0's departure date on which the train leaves each stop.
  stopDayOffsets: number[] | null;
  userTrainModel: string | null;
  userTrainName: string | null;
  loadedRouteTrainModel: string | null;
  loadedRouteTrainName: string | null;
  loadedRouteDate: string | null;
  routeFetchSeq: number;
  routeAbortController: AbortController | null;
  trainListFetchSeq: number;
  trainListAbortController: AbortController | null;
  lastRecommendations: RecommendationHint[];
  discoveredParentDates: Record<string, string>;
  setUserTrainList: (trainList: string[]) => void;
  setUserRouteList: (routeList: string[]) => void;
  setUserTrainModel: (model: string | null) => void;
  setUserTrainName: (trainName: string | null) => void;
  clearLoadedRoute: () => void;
  clearDiscoveredTrains: () => void;
  userTrainRouteInformationList: UserTrainRouteInformationList | [];
  hasTrainBeenSearchedOnce: boolean;
  isTrainFetchingLoading: boolean;
  isRouteLoading: boolean;
  offDays: string[] | [];
  setOffDays: (list: [] | string[]) => void;
  trainInformaton: TrainInformation | null;
  setTrainInformation: (trInfo: TrainInformation | null) => void;
  setUserTrainRouteInformationList: (
    userTrainRouteInformation: UserTrainRouteInformation[] | []
  ) => void;
  fetchUserTrainList: () => void;
  setHasTrainBeenSearchedOnce: (status: boolean) => void;
  setIsTrainFetchingLoading: (status: boolean) => void;
  fetchUserTrainInformation: () => void;
  extractTrainModel: (train: string) => void;
  validateAndFetchTrain: () => void;
  showRouteInformation: boolean;
  setShowRouteInformation: (status: boolean) => void;
  calculateOffDays: () => void;
};

export const useTrainStore = create<UserTrainStore>((set, get) => ({
  offDays: [],
  setOffDays: (list: [] | string[]) => set({ offDays: list }),

  setTrainInformation: (trInfo: TrainInformation | null) =>
    set({
      trainInformaton: trInfo,
    }),

  trainInformaton: null,

  showRouteInformation: false,

  setShowRouteInformation: (status: boolean) =>
    set({ showRouteInformation: status }),

  userTrainList: [],

  userTrainModel: null,

  userTrainName: null,

  loadedRouteTrainModel: null,

  loadedRouteTrainName: null,

  loadedRouteDate: null,

  routeFetchSeq: 0,

  routeAbortController: null,

  trainListFetchSeq: 0,

  trainListAbortController: null,

  routeList: [],

  stopDayOffsets: null,

  lastRecommendations: [],

  discoveredParentDates: {},

  userTrainRouteInformationList: [],

  hasTrainBeenSearchedOnce: false,

  isTrainFetchingLoading: false,

  isRouteLoading: false,

  setIsTrainFetchingLoading: (status: boolean) =>
    set({ isTrainFetchingLoading: status }),

  setHasTrainBeenSearchedOnce: (status: boolean) =>
    set({ hasTrainBeenSearchedOnce: status }),

  setUserTrainRouteInformationList: (
    userTrainRouteInformation: UserTrainRouteInformation[] | []
  ) => set({ userTrainRouteInformationList: userTrainRouteInformation }),

  setUserTrainList: (trainList) => set({ userTrainList: trainList }),

  setUserRouteList: (allRoutes) => set({ routeList: allRoutes }),

  clearLoadedRoute: () => {
    const prevController = get().routeAbortController;
    if (prevController) {
      prevController.abort();
    }
    set((state) => ({
      routeFetchSeq: state.routeFetchSeq + 1,
      routeAbortController: null,
      isRouteLoading: false,
      routeList: [],
      stopDayOffsets: null,
      trainInformaton: null,
      offDays: [],
      userTrainRouteInformationList: [],
      showRouteInformation: false,
      loadedRouteTrainModel: null,
      loadedRouteTrainName: null,
      loadedRouteDate: null,
    }));
    useRouteSearchStore.getState().resetSearch();
  },

  clearDiscoveredTrains: () => {
    const prevController = get().trainListAbortController;
    if (prevController) {
      prevController.abort();
    }
    set((state) => ({
      trainListFetchSeq: state.trainListFetchSeq + 1,
      trainListAbortController: null,
      isTrainFetchingLoading: false,
      userTrainList: [],
      hasTrainBeenSearchedOnce: false,
      lastRecommendations: [],
    }));
  },

  setUserTrainModel: (model: string | null) => {
    const { userTrainModel, loadedRouteTrainModel } = get();
    const shouldClearRoute =
      model !== userTrainModel &&
      (loadedRouteTrainModel !== null || get().routeList.length > 0);
    if (shouldClearRoute) {
      get().clearLoadedRoute();
    }
    set({ userTrainModel: model });
  },

  setUserTrainName: (name: string | null) => {
    const prevName = get().userTrainName;
    if (name !== prevName) {
      get().clearLoadedRoute();
    }
    set({
      userTrainName: name,
      userTrainModel: extractTrainModelNumber(name),
    });
  },

  fetchUserTrainList: async () => {
    const prevController = get().trainListAbortController;
    if (prevController) {
      prevController.abort();
    }
    const controller = new AbortController();
    const seq = get().trainListFetchSeq + 1;
    set({
      trainListFetchSeq: seq,
      trainListAbortController: controller,
      isTrainFetchingLoading: true,
    });

    try {
      const journeyStore = useJourneyStore.getState();
      const authorizationStore = useAuthorizationStore.getState();
      const origin = journeyStore.originStation || "";
      const destination = journeyStore.destinationStation || "";
      const formattedDate = journeyStore.formattedJourneyDate || "";
      const journeyIso = journeyStore.journeyDate || "";

      const tempUrl = `https://railspaapi.shohoz.com/v1.0/web/bookings/search-trips-v2?from_city=${encodeURIComponent(origin)}&to_city=${encodeURIComponent(destination)}&date_of_journey=${encodeURIComponent(formattedDate)}&seat_class=SHULOV`;
      const response = await fetch(tempUrl, {
        headers: railwayAuthHeaders(authorizationStore),
        signal: controller.signal,
      });

      if (controller.signal.aborted || get().trainListFetchSeq !== seq) {
        return;
      }

      if (response.status === 200) {
        const responseObject = await response.json();
        if (controller.signal.aborted || get().trainListFetchSeq !== seq) {
          return;
        }

        const rawTrains = responseObject?.data?.trains;
        if (!Array.isArray(rawTrains)) {
          addToast({
            title: "Unexpected response",
            description:
              "Server returned an invalid train list. Refresh session credentials or try again.",
            color: "danger",
            timeout: 5000,
          });
          return;
        }

        const trains = rawTrains
          .map((train: any) => String(train?.trip_number || "").trim())
          .filter(Boolean);

        // Cache ALL returned trains immediately so direct search (A -> K) takes 0 extra calls.
        const parsed = await parseAndCacheTripsPayload(
          responseObject,
          origin,
          destination,
          journeyIso
        );

        if (controller.signal.aborted || get().trainListFetchSeq !== seq) {
          return;
        }

        const nextParentDates = { ...get().discoveredParentDates };
        for (const rec of parsed.allRecords) {
          const key = `${rec.trainModel}|${normalizeCity(origin)}|${journeyIso}`;
          nextParentDates[key] = rec.parentDepartureDate;
        }

        if (isEmpty(trains)) {
          addToast({
            title: "No train found",
            description: "No train is found in your route.....",
            color: "warning",
            timeout: 1500,
          });
        } else {
          addToast({
            title: "Congrats",
            description: "Train is available for this route",
            color: "success",
            timeout: 1500,
          });
        }

        set({
          userTrainList: trains,
          hasTrainBeenSearchedOnce: true,
          lastRecommendations: parsed.recommendations,
          discoveredParentDates: nextParentDates,
        });
      } else {
        addToast({
          title: "Request not successfull",
          description:
            response.status === 401
              ? "401 Unauthorized. Re-copy a fresh token, x-device-key, and x-device-id from eticket.railway.gov.bd after login."
              : `Server returned ${response.status}. Check token/SSDK/UUDID.`,
          color: "danger",
          timeout: 6000,
        });
      }
    } catch (e: any) {
      if (
        controller.signal.aborted ||
        get().trainListFetchSeq !== seq ||
        e?.name === "AbortError"
      ) {
        return;
      }
      addToast({
        title: "Request error",
        description: e.toString(),
        color: "danger",
        timeout: 2000,
      });
    } finally {
      if (get().trainListFetchSeq === seq) {
        set({
          isTrainFetchingLoading: false,
          trainListAbortController: null,
        });
      }
    }
  },

  fetchUserTrainInformation: async () => {
    if (get().isRouteLoading) return;
    const journeyStore = useJourneyStore.getState();
    const requestTrainModel = get().userTrainModel;
    const requestTrainName = get().userTrainName;
    const requestJourneyDate = journeyStore.journeyDate;
    const originCity = journeyStore.originStation || "";

    if (!requestTrainModel || !requestTrainName || !requestJourneyDate) {
      addToast({
        title: "Date or Train Name error",
        description:
          "Make sure you set both journey date and train name correctly.",
        color: "danger",
        timeout: 3000,
      });
      return;
    }

    const prevController = get().routeAbortController;
    if (prevController) {
      prevController.abort();
    }
    const controller = new AbortController();
    const seq = get().routeFetchSeq + 1;
    useRouteSearchStore.getState().resetSearch();
    set({
      routeFetchSeq: seq,
      routeAbortController: controller,
      isRouteLoading: true,
      routeList: [],
      stopDayOffsets: null,
      trainInformaton: null,
      offDays: [],
      userTrainRouteInformationList: [],
      showRouteInformation: false,
      loadedRouteTrainModel: null,
      loadedRouteTrainName: null,
      loadedRouteDate: null,
    });

    try {
      const discoveredKey =
        requestTrainModel && originCity && requestJourneyDate
          ? `${requestTrainModel.trim()}|${normalizeCity(originCity)}|${requestJourneyDate}`
          : "";
      const routeDepartureDate =
        (discoveredKey && get().discoveredParentDates[discoveredKey]) ||
        requestJourneyDate;

      const response = await fetch(
        "https://railspaapi.shohoz.com/v1.0/web/train-routes",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: requestTrainModel,
            departure_date_time: routeDepartureDate,
          }),
          signal: controller.signal,
        }
      );

      if (controller.signal.aborted || get().routeFetchSeq !== seq) {
        return;
      }

      if (response.status === 200) {
        const routeDataObject = await response.json();
        if (controller.signal.aborted || get().routeFetchSeq !== seq) {
          return;
        }

        const routes = routeDataObject?.data?.routes;
        if (!Array.isArray(routes) || routes.length < 2) {
          addToast({
            title: "Route unavailable",
            description:
              "No valid stop list returned for this train and date. Try another date or train.",
            color: "warning",
            timeout: 2500,
          });
          return;
        }

        const cityList = routes.map((route: { city: string }) => route.city);
        const offsets = computeDayOffsets(routes);
        set({
          trainInformaton: routeDataObject.data,
          userTrainRouteInformationList: routes,
          routeList: cityList,
          stopDayOffsets: offsets,
          loadedRouteTrainModel: requestTrainModel,
          loadedRouteTrainName: requestTrainName,
          loadedRouteDate: requestJourneyDate,
        });
        useRouteSearchStore.getState().syncFromLoadedRoute(cityList);
        addToast({
          title: "Route loaded",
          description: "Select your starting and destination stops below.",
          color: "success",
          timeout: 1500,
        });
      } else {
        addToast({
          title: "Request Error",
          description: "Check if train name, date is ok...or try again...",
          color: "warning",
          timeout: 2000,
        });
      }
    } catch (error) {
      if (
        controller.signal.aborted ||
        get().routeFetchSeq !== seq ||
        (error instanceof Error && error.name === "AbortError")
      ) {
        return;
      }
      addToast({
        title: "Error occurred",
        description: error instanceof Error ? error.message : "Try again...",
        color: "danger",
        timeout: 3000,
      });
    } finally {
      if (get().routeFetchSeq === seq) {
        set({ isRouteLoading: false, routeAbortController: null });
      }
    }
  },

  extractTrainModel: (train: string) => {
    const model = extractTrainModelNumber(train);
    get().setUserTrainModel(model);
  },

  validateAndFetchTrain: async () => {
    if (get().isTrainFetchingLoading) return;
    const journeyStore = useJourneyStore.getState();
    const trainStore = get();
    const journeyDate = journeyStore.journeyDate;
    const originStation = journeyStore.originStation;
    const destinationStation = journeyStore.destinationStation;

    if (!journeyDate) {
      addToast({
        title: "Date error",
        description: `Journey date must be selected`,
        color: "warning",
        timeout: 1500,
      });
      return;
    }

    if (!originStation || !destinationStation) {
      addToast({
        title: "Station Error",
        description: "Select both origin and destination stations",
        color: "warning",
        timeout: 3000,
      });
      return;
    }

    if (originStation === destinationStation) {
      addToast({
        title: "Station Error",
        description: `Origin Station and Destination station can't be same....`,
        color: "warning",
        timeout: 3000,
      });
      return;
    }

    const isJourneyInfoValid = Boolean(
      journeyDate &&
        originStation &&
        destinationStation &&
        originStation !== destinationStation
    );
    journeyStore.setShowProperJourneyInformationAlert(!isJourneyInfoValid);
    journeyStore.setIsReadyToFetchUserTrainList(isJourneyInfoValid);

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      addToast({
        title: "Internet Error",
        description: `Check if internet connection is ok`,
        color: "danger",
        timeout: 3000,
      });
      return;
    }

    if (isJourneyInfoValid) {
      trainStore.clearLoadedRoute();
      trainStore.setUserTrainName(null);
      trainStore.setUserTrainModel(null);
      set({
        userTrainList: [],
        lastRecommendations: [],
        isTrainFetchingLoading: true,
        hasTrainBeenSearchedOnce: false,
      });

      addToast({
        title: "Request sent",
        description: `Trying to fetch train list`,
        color: "primary",
        timeout: 800,
      });

      trainStore.fetchUserTrainList();
    } else {
      addToast({
        title: "Invalid Journey Info",
        description: "Fix journey information correctly....",
        color: "danger",
        timeout: 1500,
      });
      trainStore.setHasTrainBeenSearchedOnce(false);
    }
  },

  calculateOffDays: () => {
    const { trainInformaton, setOffDays } = get();
    const allDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const activeDays = (trainInformaton?.days || []).map((day) =>
      day.toLowerCase()
    );
    const offDays = allDays.filter(
      (day) => !activeDays.includes(day.toLowerCase())
    );
    setOffDays(offDays);
  },
}));

// Keep train selection, loaded route, and discovered train lists strictly in sync
// with journey date and corridor inputs so stale data can never be searched.
useJourneyStore.subscribe((state, prev) => {
  if (state.journeyDate !== prev.journeyDate && prev.journeyDate !== null) {
    const train = useTrainStore.getState();
    train.clearDiscoveredTrains();
    train.setUserTrainName(null);
    train.clearLoadedRoute();
    return;
  }

  if (
    state.originStation !== prev.originStation ||
    state.destinationStation !== prev.destinationStation
  ) {
    const train = useTrainStore.getState();
    train.clearDiscoveredTrains();
    train.setUserTrainName(null);
    train.clearLoadedRoute();
  }
});

// Abort any in-flight Find Trains request if credentials are cleared.
useAuthorizationStore.subscribe((state) => {
  const hasAuth = Boolean(state.token && state.ssdk && state.uudid);
  if (!hasAuth) {
    const train = useTrainStore.getState();
    if (train.isTrainFetchingLoading || train.trainListAbortController) {
      train.clearDiscoveredTrains();
    }
  }
});
