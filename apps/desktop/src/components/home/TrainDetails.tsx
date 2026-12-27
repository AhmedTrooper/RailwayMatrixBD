import { Button } from "@heroui/react";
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
    <div className="w-full grid gap-3">
      {trainInformaton && <TrainInformation />}

      {!isEmpty(userTrainRouteInformationList) && (
        <Button
          size="sm"
          variant="bordered"
          className="w-fit font-semibold justify-self-center rail-btn-secondary"
          startContent={
            showRouteInformation ? (
              <ChevronUp size={16} />
            ) : (
              <ChevronDown size={16} />
            )
          }
          onPress={() => setShowRouteInformation(!showRouteInformation)}
        >
          {showRouteInformation
            ? "Hide Full Route"
            : `Show Full Route (${userTrainRouteInformationList.length} stops)`}
        </Button>
      )}

      {showRouteInformation && !isEmpty(userTrainRouteInformationList) && (
        <RouteInformation />
      )}
    </div>
  );
}
