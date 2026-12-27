import { addToast, Alert, Button } from "@heroui/react";
import { Card, CardBody, CardHeader } from "@heroui/card";
import { ArrowLeftRight, Compass, Route, Search } from "lucide-react";
import { isEmpty } from "lodash";
import OriginStationDropDown from "./OriginStationDropdown";
import DestinationStationDropDown from "./DestinationStationDropDown";
import DatePickerComponent from "./DatePickerComponent";
import JourneyInfo from "./JourneyInfo";
import { useTrainStore } from "@/store/trainStore";
import UserTrainListComponent from "./UserTrainListComponent";
import UserTrainListEmptyAlert from "./UserTrainListEmptyAlert";
import LoaderComponent from "./LoaderComponent";
import { useJourneyStore } from "@/store/journeyStore";
import MannualTrainSelection from "./MannualTrainSelection";
import OnlyTrainSelectionError from "./OnlyTrainSelectionError";
import ProperJourneyInformationAlert from "./ProperJourneyInformationAlert";
import { useAuthorizationStore } from "@/store/AuthorizationStore";
import { useLayoutStore } from "@/store/layoutStore";
import { isLoadedRouteMatchingSelection } from "@/utils/routeSelection";

export default function TrainForm() {
  const userTrainList = useTrainStore((state) => state.userTrainList);
  const token = useAuthorizationStore((state) => state.token);
  const ssdk = useAuthorizationStore((state) => state.ssdk);
  const uudid = useAuthorizationStore((state) => state.uudid);
  const isAuthorized = Boolean(token && ssdk && uudid);

  const hasTrainBeenSearchedOnce = useTrainStore(
    (state) => state.hasTrainBeenSearchedOnce
  );
  const isTrainFetchingLoading = useTrainStore(
    (state) => state.isTrainFetchingLoading
  );
  const isRouteLoading = useTrainStore((state) => state.isRouteLoading);
  const setShowProperJourneyInformationAlert = useJourneyStore(
    (state) => state.setShowProperJourneyInformationAlert
  );
  const showProperJourneyInformationAlert = useJourneyStore(
    (state) => state.showProperJourneyInformationAlert
  );
  const journeyDate = useJourneyStore((state) => state.journeyDate);
  const originStation = useJourneyStore((state) => state.originStation);
  const destinationStation = useJourneyStore(
    (state) => state.destinationStation
  );
  const setOriginStation = useJourneyStore((state) => state.setOriginStation);
  const setDestinationStation = useJourneyStore(
    (state) => state.setDestinationStation
  );
  const sidebarOpen = useLayoutStore((state) => state.sidebarOpen);
  const userTrainName = useTrainStore((state) => state.userTrainName);
  const userTrainModel = useTrainStore((state) => state.userTrainModel);
  const routeList = useTrainStore((state) => state.routeList);
  const loadedRouteTrainModel = useTrainStore(
    (state) => state.loadedRouteTrainModel
  );
  const loadedRouteTrainName = useTrainStore(
    (state) => state.loadedRouteTrainName
  );
  const loadedRouteDate = useTrainStore((state) => state.loadedRouteDate);
  const fetchUserTrainInformation = useTrainStore(
    (state) => state.fetchUserTrainInformation
  );
  const validateAndFetchTrain = useTrainStore(
    (state) => state.validateAndFetchTrain
  );

  const hasMatchingRoute = isLoadedRouteMatchingSelection({
    userTrainModel,
    userTrainName,
    journeyDate,
    routeList,
    loadedRouteTrainModel,
    loadedRouteTrainName,
    loadedRouteDate,
  });

  const handleSwapStations = () => {
    const prevOrigin = originStation;
    const prevDest = destinationStation;
    setOriginStation(prevDest);
    setDestinationStation(prevOrigin);
  };

  const hasJourneySelection = Boolean(
    originStation || destinationStation || userTrainName
  );

  return (
    <Card className="w-full min-w-0 rail-card rounded-2xl">
      <CardHeader className="flex items-center justify-between gap-2.5 px-4 sm:px-5 pt-4 pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-400/30 flex items-center justify-center text-sky-300 shrink-0">
            <Compass size={16} />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-rail-ink leading-tight truncate">
              Trip &amp; Train Setup
            </h2>
            <p className="text-[11px] text-rail-subtle truncate">
              Search trains by corridor or choose one manually
            </p>
          </div>
        </div>
      </CardHeader>

      <CardBody className="grid gap-3.5 p-4 sm:p-5">
        {/* Origin ⇄ Destination row */}
        <div
          className={
            sidebarOpen
              ? "grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2"
              : "grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2"
          }
        >
          <OriginStationDropDown />

          <button
            type="button"
            aria-label="Swap origin and destination"
            title="Swap origin and destination"
            onClick={handleSwapStations}
            className="mx-auto flex h-9 w-9 items-center justify-center rounded-full border border-slate-700/80 bg-rail-raised text-rail-muted hover:border-sky-400/50 hover:bg-rail-hover hover:text-sky-200 transition-colors shrink-0 cursor-pointer"
          >
            <ArrowLeftRight size={15} />
          </button>

          <DestinationStationDropDown />
        </div>

        {/* Date + Find Trains row */}
        <div
          className={
            sidebarOpen
              ? "grid grid-cols-1 xl:grid-cols-2 gap-2.5 items-stretch"
              : "grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-stretch"
          }
        >
          <DatePickerComponent />
          <Button
            variant="bordered"
            className="w-full h-12 font-semibold rail-btn-secondary"
            startContent={
              isAuthorized && !isTrainFetchingLoading ? (
                <Search size={16} />
              ) : undefined
            }
            isLoading={isTrainFetchingLoading}
            isDisabled={!isAuthorized || isTrainFetchingLoading}
            onPress={() => {
              validateAndFetchTrain();
            }}
          >
            {isAuthorized ? "Find Trains" : "Credentials Required"}
          </Button>
        </div>

        {originStation &&
          destinationStation &&
          originStation === destinationStation && (
            <Alert color="warning" className="w-full text-xs">
              Origin and Destination must be different.
            </Alert>
          )}

        {showProperJourneyInformationAlert && <ProperJourneyInformationAlert />}

        {isTrainFetchingLoading && <LoaderComponent />}

        {!isEmpty(userTrainList) && <UserTrainListComponent />}

        {!isTrainFetchingLoading &&
          hasTrainBeenSearchedOnce &&
          isEmpty(userTrainList) && <UserTrainListEmptyAlert />}

        {hasJourneySelection && <JourneyInfo />}

        {userTrainName && !journeyDate && <OnlyTrainSelectionError />}

        {/* Clean OR divider */}
        <div className="relative flex items-center py-1">
          <div className="flex-1 border-t border-slate-800" />
          <span className="px-3 text-[10px] font-semibold uppercase tracking-widest text-rail-subtle whitespace-nowrap">
            Or pick a train directly
          </span>
          <div className="flex-1 border-t border-slate-800" />
        </div>

        <div className="grid gap-2">
          <MannualTrainSelection />
          {!userTrainName && (
            <p className="text-[11px] text-rail-subtle">
              Pick a train above (or from Find Trains results) to load its full
              stop timeline.
            </p>
          )}
        </div>

        {userTrainName && journeyDate && !hasMatchingRoute && (
          <div
            role="note"
            data-testid="load-route-required-notice"
            className="rounded-xl border border-sky-400/35 bg-blue-500/10 px-3 py-2 text-[11px] leading-relaxed text-sky-100"
          >
            <span className="font-semibold text-sky-200">Next step:</span> Click{" "}
            <span className="font-semibold text-white">Load Train Route</span>{" "}
            to load stops for{" "}
            <span className="font-semibold text-sky-200">{userTrainName}</span>{" "}
            before searching tickets.
          </div>
        )}

        <div className="flex justify-center pt-1.5">
          <Button
            className="w-full sm:w-auto sm:min-w-[220px] h-11 px-6 font-bold rail-btn-gradient"
            startContent={
              isAuthorized && !isRouteLoading ? <Route size={16} /> : undefined
            }
            isLoading={isRouteLoading}
            isDisabled={!isAuthorized || isRouteLoading}
            onPress={() => {
              setShowProperJourneyInformationAlert(false);
              if (userTrainName && journeyDate) {
                fetchUserTrainInformation();
              } else {
                addToast({
                  title: "Date or Train Name error",
                  description:
                    "Make sure you set both journey date and train name correctly.",
                  color: "danger",
                  timeout: 3000,
                });
              }
            }}
          >
            {!isAuthorized
              ? "Credentials Required"
              : hasMatchingRoute
              ? "Reload Train Route"
              : "Load Train Route"}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
