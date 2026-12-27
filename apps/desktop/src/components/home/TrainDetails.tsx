import { isEmpty } from "lodash";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useTrainStore } from "@/store/trainStore";
import RouteInformation from "./RouteInformation";
import TrainInformation from "./TrainInformation";

export default function TrainDetails() {
  const userTrainRouteInformationList = useTrainStore(
    (state) => state.userTrainRouteInformationList
  );
  const showRouteInformation = useTrainStore(
    (state) => state.showRouteInformation
  );
  const setShowRouteInformation = useTrainStore(
    (state) => state.setShowRouteInformation
  );
  const trainInformaton = useTrainStore((state) => state.trainInformaton);

  if (!trainInformaton && isEmpty(userTrainRouteInformationList)) {
    return null;
  }

  return (
    <div className="w-full min-w-0 grid gap-2.5">
      <div className="flex items-center justify-between gap-2 px-0.5 select-none">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-rail-subtle">
          Loaded Train
        </h2>
        {!isEmpty(userTrainRouteInformationList) && (
          <button
            type="button"
            onClick={() => setShowRouteInformation(!showRouteInformation)}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-nord-frost hover:bg-rail-hover hover:text-nord-teal transition-colors cursor-pointer"
          >
            {showRouteInformation ? (
              <ChevronUp size={13} />
            ) : (
              <ChevronDown size={13} />
            )}
            <span>
              {showRouteInformation
                ? "Hide Stops"
                : `${userTrainRouteInformationList.length} Stops`}
            </span>
          </button>
        )}
      </div>

      {trainInformaton && <TrainInformation />}

      {showRouteInformation && !isEmpty(userTrainRouteInformationList) && (
        <RouteInformation />
      )}
    </div>
  );
}
