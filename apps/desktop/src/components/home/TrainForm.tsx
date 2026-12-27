import { addToast, Alert, Button } from "@heroui/react";
import { ArrowUpDown, Route, Search } from "lucide-react";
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
    <div className="w-full min-w-0 grid gap-3.5">
      {/* Group 1: Corridor & Date (macOS native inset group) */}
      <section className="grid gap-2 min-w-0">
        <div className="flex items-center justify-between gap-2 px-0.5 select-none">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-rail-subtle">
            Corridor &amp; Date
          </h2>
          <button
            type="button"
            aria-label="Swap origin and destination"
            title="Swap origin and destination"
            onClick={handleSwapStations}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-rail-subtle hover:bg-rail-hover hover:text-rail-ink transition-colors cursor-pointer"
          >
            <ArrowUpDown size={11} />
            <span>Swap</span>
          </button>
        </div>

        <div className="rounded-lg border border-rail-border bg-rail-surface p-2.5 sm:p-3 grid gap-2.5 min-w-0">
          <div className="grid grid-cols-1 gap-2 min-w-0">
            <OriginStationDropDown />
            <DestinationStationDropDown />
          </div>

          <div className="grid grid-cols-1 min-[360px]:grid-cols-[minmax(0,1fr)_auto] gap-2 items-stretch min-w-0">
            <DatePickerComponent />
            <Button
              variant="bordered"
              className="w-full min-[360px]:w-auto h-12 px-3.5 text-xs font-semibold rounded-md rail-btn-secondary shrink-0"
              startContent={
                isAuthorized && !isTrainFetchingLoading ? (
                  <Search size={14} />
                ) : undefined
              }
              isLoading={isTrainFetchingLoading}
              isDisabled={!isAuthorized || isTrainFetchingLoading}
              onPress={() => {
                validateAndFetchTrain();
              }}
            >
              {isAuthorized ? "Find Trains" : "Auth Needed"}
            </Button>
          </div>
        </div>
      </section>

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

      {/* Group 2: Direct Train & Route Loader */}
      <section className="grid gap-2 min-w-0">
        <div className="flex items-center justify-between gap-2 px-0.5 select-none">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-rail-subtle">
            Train &amp; Route
          </h2>
          <span className="text-[10px] text-rail-subtle">
            Or pick directly
          </span>
        </div>

        <div className="rounded-lg border border-rail-border bg-rail-surface p-2.5 sm:p-3 grid gap-2.5 min-w-0">
          <MannualTrainSelection />

          {!userTrainName && (
            <p className="text-[11px] text-rail-subtle leading-snug">
              Select a train above or from Find Trains to load its stop list.
            </p>
          )}

          {userTrainName && journeyDate && !hasMatchingRoute && (
            <div
              role="note"
              data-testid="load-route-required-notice"
              className="rounded-md border border-nord-frost/35 bg-nord-ocean/20 px-2.5 py-2 text-[11px] leading-relaxed text-rail-muted"
            >
              <span className="font-semibold text-nord-frost">Next step:</span>{" "}
              Click <span className="font-semibold text-rail-ink">Load Train Route</span>{" "}
              for{" "}
              <span className="font-semibold text-nord-frost">{userTrainName}</span>.
            </div>
          )}

          <Button
            className="w-full h-9 text-xs font-semibold rounded-md rail-btn-gradient"
            startContent={
              isAuthorized && !isRouteLoading ? <Route size={14} /> : undefined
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
      </section>
    </div>
  );
}
