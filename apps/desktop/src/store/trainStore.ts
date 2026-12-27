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
import { useRouteSearchStore } from "./routeSearchStore";

type UserTrainStore = {
  userTrainList: string[] | [];
  routeList: string[];
  // Days after stop 0's departure date on which the train leaves each stop.
  stopDayOffsets: number[] | null;
  userTrainModel: string | null;
  userTrainName: string | null;
  lastRecommendations: RecommendationHint[];
  discoveredParentDates: Record<string, string>;
  setUserTrainList: (trainList: string[] | []) => void;
  setUserRouteList: (routeList: string[] | []) => void;
  setUserTrainModel: (model: string | null) => void;
  setUserTrainName: (trainName: string | null) => void;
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

  setUserTrainModel: (model: string | null) => set({ userTrainModel: model }),

  setUserTrainName: (name: string | null) =>
    set({
      userTrainName: name,
    }),

  fetchUserTrainList: async () => {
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
      });
      if (response.status === 200) {
        const responseObject = await response.json();
        const trains = (responseObject?.data?.trains || []).map((train: any) =>
          String(train?.trip_number || "").trim()
        );

        // Cache ALL returned trains immediately so direct search (A -> K) takes 0 extra calls.
        const parsed = await parseAndCacheTripsPayload(
          responseObject,
          origin,
          destination,
          journeyIso
        );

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
      addToast({
        title: "Request error",
        description: e.toString(),
        color: "danger",
        timeout: 2000,
      });
    } finally {
      get().setIsTrainFetchingLoading(false);
    }
  },

  fetchUserTrainInformation: async () => {
    if (get().isRouteLoading) return;
    set({ isRouteLoading: true });
    try {
      const journeyStore = useJourneyStore.getState();
      const userTrainModel = get().userTrainModel;
      const journeyDate = journeyStore.journeyDate;
      const originCity = journeyStore.originStation || "";
      const discoveredKey =
        userTrainModel && originCity && journeyDate
          ? `${userTrainModel.trim()}|${normalizeCity(originCity)}|${journeyDate}`
          : "";
      const routeDepartureDate =
        (discoveredKey && get().discoveredParentDates[discoveredKey]) ||
        journeyDate;

      set({
        trainInformaton: null,
        offDays: [],
        userTrainRouteInformationList: [],
      });

      const response = await fetch(
        "https://railspaapi.shohoz.com/v1.0/web/train-routes",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: userTrainModel,
            departure_date_time: routeDepartureDate,
          }),
        }
      );

      if (response.status === 200) {
        addToast({
          title: "Route loaded",
          description: "Select your starting and destination stops below.",
          color: "success",
          timeout: 1500,
        });
        const routeDataObject = await response.json();
        set({ trainInformaton: routeDataObject.data });

        const routes = routeDataObject?.data?.routes;
        if (!Array.isArray(routes)) return;

        set({ userTrainRouteInformationList: routes });
        const cityList = routes.map((route: { city: string }) => route.city);
        const offsets = computeDayOffsets(routes);
        set({
          routeList: cityList,
          stopDayOffsets: offsets,
        });
        useRouteSearchStore.getState().syncFromLoadedRoute(cityList);
      } else {
        addToast({
          title: "Request Error",
          description: "Check if train name, date is ok...or try again...",
          color: "warning",
          timeout: 2000,
        });
      }
    } catch (error) {
      addToast({
        title: "Error occurred",
        description: error instanceof Error ? error.message : "Try again...",
        color: "danger",
        timeout: 3000,
      });
    } finally {
      set({ isRouteLoading: false });
    }
  },

  extractTrainModel: (train: string) => {
    const match = train.match(/\((\d+)\)/);
    if (match) {
      set({ userTrainModel: match[1] });
    }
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
      trainStore.setUserTrainName(null);
      trainStore.setUserTrainModel(null);
      trainStore.setUserTrainList([]);
      trainStore.setIsTrainFetchingLoading(true);
      trainStore.setHasTrainBeenSearchedOnce(true);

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
