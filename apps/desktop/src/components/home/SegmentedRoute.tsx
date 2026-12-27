import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Spinner } from "@heroui/react";
import { RefreshCw, Search, Square, Ticket } from "lucide-react";
import { useAuthorizationStore } from "@/store/AuthorizationStore";
import { useJourneyStore } from "@/store/journeyStore";
import { useRouteSearchStore } from "@/store/routeSearchStore";
import { useTrainStore } from "@/store/trainStore";
import {
  expectedParentDepartureDate,
  getWeekdayShort,
  isParentDateOffDay,
  isoToRailwayDate,
} from "@/utils/journeyDates";
import { isLoadedRouteMatchingSelection } from "@/utils/routeSelection";
import { normalizeCity } from "@/utils/seatCacheDb";
import SegmentedOriginStationDropdown from "./SegmentedOriginStationDropdown";
import SegmentedDestinationStationDropdown from "./SegmentedDestinationStationDropdown";
import RouteGraph from "./RouteGraph";
import SegmentedRouteList from "./SegmentedRouteList";
import SegmentedRouteNotFound from "./SegmentedRouteNotFound";
import CacheRefreshAdvisory from "./CacheRefreshAdvisory";

export default function SegmentedRoute() {
  const routeList = useTrainStore((state) => state.routeList);
  const routeInfoList = useTrainStore(
    (state) => state.userTrainRouteInformationList
  );
  const stopDayOffsets = useTrainStore((state) => state.stopDayOffsets);
  const trainInformaton = useTrainStore((state) => state.trainInformaton);
  const userTrainList = useTrainStore((state) => state.userTrainList);
  const discoveredParentDates = useTrainStore(
    (state) => state.discoveredParentDates
  );
  const userTrainName = useTrainStore((state) => state.userTrainName);
  const userTrainModel = useTrainStore((state) => state.userTrainModel);
  const loadedRouteTrainModel = useTrainStore(
    (state) => state.loadedRouteTrainModel
  );
  const loadedRouteTrainName = useTrainStore(
    (state) => state.loadedRouteTrainName
  );
  const loadedRouteDate = useTrainStore((state) => state.loadedRouteDate);
  const journeyDate = useJourneyStore((state) => state.journeyDate);
  const token = useAuthorizationStore((state) => state.token);
  const ssdk = useAuthorizationStore((state) => state.ssdk);
  const uudid = useAuthorizationStore((state) => state.uudid);
  const isAuthorized = Boolean(token && ssdk && uudid);

  const startStation = useRouteSearchStore((state) => state.startStation);
  const endStation = useRouteSearchStore((state) => state.endStation);
  const isSearching = useRouteSearchStore((state) => state.isSearching);
  const progress = useRouteSearchStore((state) => state.progress);
  const result = useRouteSearchStore((state) => state.result);
  const startSearch = useRouteSearchStore((state) => state.startSearch);
  const stopSearch = useRouteSearchStore((state) => state.stopSearch);

  const [selectedSegmentIndex, setSelectedSegmentIndex] = useState<
    number | null
  >(null);

  useEffect(() => {
    setSelectedSegmentIndex(null);
  }, [result]);

  const startIndex = useMemo(() => {
    if (!startStation) return -1;
    const norm = normalizeCity(startStation);
    return routeList.findIndex((city) => normalizeCity(city) === norm);
  }, [routeList, startStation]);

  const endIndex = useMemo(() => {
    if (!endStation) return -1;
    const norm = normalizeCity(endStation);
    return routeList.findIndex((city) => normalizeCity(city) === norm);
  }, [routeList, endStation]);

  const hasMatchingRoute = isLoadedRouteMatchingSelection({
    userTrainModel,
    userTrainName,
    journeyDate,
    routeList,
    loadedRouteTrainModel,
    loadedRouteTrainName,
    loadedRouteDate,
  });

  const effectiveParentDate = useMemo(() => {
    if (!hasMatchingRoute || !journeyDate || startIndex < 0) return null;
    const computed = expectedParentDepartureDate(
      journeyDate,
      stopDayOffsets,
      startIndex
    );
    const key =
      userTrainModel && routeList[startIndex]
        ? `${userTrainModel.trim()}|${normalizeCity(routeList[startIndex])}|${journeyDate}`
        : "";
    return (key && discoveredParentDates[key]) || computed;
  }, [
    hasMatchingRoute,
    journeyDate,
    startIndex,
    stopDayOffsets,
    userTrainModel,
    routeList,
    discoveredParentDates,
  ]);

  const isConfirmedInTrainList = Boolean(
    userTrainName && userTrainList.includes(userTrainName)
  );
  const isSelectedDateOffDay = Boolean(
    effectiveParentDate &&
      !isConfirmedInTrainList &&
      isParentDateOffDay(effectiveParentDate, trainInformaton?.days)
  );

  const canSearch =
    isAuthorized &&
    hasMatchingRoute &&
    !isSearching &&
    startIndex >= 0 &&
    endIndex > startIndex;

  return (
    <div className="w-full min-w-0 grid gap-3.5">
      {/* Native workspace command bar for stop selection & search actions */}
      <div className="w-full min-w-0 rounded-lg border border-rail-border bg-rail-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-rail-border bg-rail-chrome/65 select-none">
          <div className="flex items-center gap-2 min-w-0">
            <Ticket size={14} className="text-nord-frost shrink-0" />
            <h2 className="text-xs sm:text-[13px] font-semibold text-rail-ink truncate">
              Segmented Ticket Finder
            </h2>
          </div>
          <span className="text-[11px] text-rail-subtle truncate">
            Max 4 tickets · Sequential · 10m cache · Counter + Online
          </span>
        </div>

        <div className="p-3.5 grid gap-3 min-w-0">
          {!hasMatchingRoute && (
            <Alert color="warning" className="w-full text-xs">
              Selected train or journey date changed. Click Load Train Route
              first so stops match the chosen train before searching tickets.
            </Alert>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <SegmentedOriginStationDropdown />
            <SegmentedDestinationStationDropdown />
          </div>

          {isSelectedDateOffDay && effectiveParentDate && (
            <Alert
              color="warning"
              data-testid="off-day-warning"
              className="w-full text-xs"
            >
              {userTrainName || "This train"} normally does not run on{" "}
              {getWeekdayShort(effectiveParentDate)} (
              {isoToRailwayDate(effectiveParentDate)} — off day). Pick another
              date unless a special holiday trip is scheduled.
            </Alert>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              className="h-9 px-4 text-xs font-semibold rounded-md w-full sm:w-auto rail-btn-gradient"
              startContent={<Search size={14} />}
              isDisabled={!canSearch}
              onPress={() => startSearch({ forceRefresh: false })}
            >
              Search Tickets
            </Button>

            <Button
              size="sm"
              variant="bordered"
              className="h-9 px-3.5 text-xs font-medium rounded-md w-full sm:w-auto rail-btn-secondary"
              startContent={<RefreshCw size={13} />}
              isDisabled={!canSearch}
              onPress={() => startSearch({ forceRefresh: true })}
            >
              Force Refresh
            </Button>

            {isSearching && (
              <Button
                size="sm"
                color="danger"
                variant="flat"
                className="h-9 px-3.5 text-xs font-semibold rounded-md w-full sm:w-auto"
                startContent={<Square size={12} />}
                onPress={() => stopSearch()}
              >
                Stop
              </Button>
            )}
          </div>
        </div>
      </div>

      <CacheRefreshAdvisory
        oldestCacheTimestamp={
          !isSearching && result && result.cacheHits > 0
            ? result.oldestCacheTimestamp
            : null
        }
        canForceRefresh={canSearch}
        onForceRefresh={() => startSearch({ forceRefresh: true })}
      />

      {isSearching && progress && (
        <div className="rounded-lg border border-nord-frost/35 bg-nord-ocean/20 px-3.5 py-3 grid gap-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-nord-frost">
            <Spinner size="sm" color="primary" />
            <span>
              Phase {progress.phase}/{progress.maxPhases} — {progress.message}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-rail-muted tabular-nums">
            <span>API calls: {progress.apiCalls}</span>
            <span>Cache hits: {progress.cacheHits}</span>
            <span>Dead ends pruned: {progress.deadStopCount}</span>
            <span>Delay: 1s normal / 2s retry</span>
          </div>
        </div>
      )}

      {!isSearching && result?.status === "stopped" && (
        <Alert color="warning" className="w-full text-xs">
          Search stopped. Graph hidden to avoid showing incomplete results.
        </Alert>
      )}

      {!isSearching &&
        (result?.status === "rate_limited" ||
          result?.status === "auth_error") && (
          <Alert color="danger" className="w-full text-xs">
            {result.errorMessage ||
              "Search stopped immediately to protect your account."}
          </Alert>
        )}

      {!isSearching && result?.status === "not_found" && (
        <SegmentedRouteNotFound
          apiCalls={result.apiCalls}
          cacheHits={result.cacheHits}
          notOnSaleStops={result.notOnSaleStops}
        />
      )}

      {!isSearching &&
        result?.status === "found" &&
        result.segments.length > 0 &&
        startIndex >= 0 &&
        endIndex > startIndex && (
          <div className="grid gap-3.5 min-w-0">
            <RouteGraph
              routeList={routeList}
              routeInfoList={routeInfoList}
              startIndex={startIndex}
              endIndex={endIndex}
              result={result}
              selectedSegmentIndex={selectedSegmentIndex}
              onSelectSegment={setSelectedSegmentIndex}
            />
            <SegmentedRouteList
              trainName={userTrainName}
              segments={result.segments}
              selectedSegmentIndex={selectedSegmentIndex}
              onSelectSegment={setSelectedSegmentIndex}
            />
          </div>
        )}
    </div>
  );
}
