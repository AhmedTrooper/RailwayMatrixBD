import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Card, CardBody, Spinner } from "@heroui/react";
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
    <Card className="w-full min-w-0 rail-card rounded-2xl">
      <CardBody className="grid gap-4 p-4 sm:p-5 min-w-0">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-400/30 flex items-center justify-center text-sky-300 shrink-0 mt-0.5">
            <Ticket size={16} />
          </span>
          <div className="space-y-0.5 min-w-0">
            <h2 className="text-base sm:text-xl font-bold rail-heading-gradient">
              Segmented Ticket Finder
            </h2>
            <p className="text-xs text-rail-muted leading-relaxed">
              Finds the fewest tickets (max 4) sequentially with 10-minute local
              cache. Matches website Counter + Online availability and displays
              both separately.
            </p>
          </div>
        </div>

        {!hasMatchingRoute && (
          <Alert color="warning" className="w-full text-xs">
            Selected train or journey date changed. Click Load Train Route first
            so stops match the chosen train before searching tickets.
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
            className="font-bold w-full sm:w-auto rail-btn-gradient"
            startContent={<Search size={16} />}
            isDisabled={!canSearch}
            onPress={() => startSearch({ forceRefresh: false })}
          >
            Search Tickets
          </Button>

          <Button
            variant="bordered"
            className="font-semibold w-full sm:w-auto border-slate-700 bg-rail-raised/80 hover:bg-rail-hover text-rail-ink"
            startContent={<RefreshCw size={15} />}
            isDisabled={!canSearch}
            onPress={() => startSearch({ forceRefresh: true })}
          >
            Force Refresh
          </Button>

          {isSearching && (
            <Button
              color="danger"
              variant="flat"
              className="font-semibold w-full sm:w-auto"
              startContent={<Square size={14} />}
              onPress={() => stopSearch()}
            >
              Stop
            </Button>
          )}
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
          <div className="rounded-xl border border-blue-400/30 bg-blue-500/10 p-3 sm:p-4 grid gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-sky-200">
              <Spinner size="sm" color="primary" />
              <span>
                Phase {progress.phase}/{progress.maxPhases} —{" "}
                {progress.message}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-rail-muted">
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
      </CardBody>
    </Card>
  );
}
