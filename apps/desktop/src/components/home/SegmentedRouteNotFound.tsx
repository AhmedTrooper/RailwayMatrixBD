import { Alert } from "@heroui/alert";
import { NotOnSaleStopInfo } from "@/utils/routeSearchEngine";

interface SegmentedRouteNotFoundProps {
  apiCalls?: number;
  cacheHits?: number;
  notOnSaleStops?: NotOnSaleStopInfo[];
}

export default function SegmentedRouteNotFound({
  apiCalls = 0,
  cacheHits = 0,
  notOnSaleStops = [],
}: SegmentedRouteNotFoundProps) {
  return (
    <div className="grid w-full gap-2">
      <Alert color="danger" className="w-full">
        <div className="space-y-1 text-sm">
          <p className="font-semibold">
            No route found (within max 4 tickets)
          </p>
          <p className="text-xs opacity-90">
            Completed with {apiCalls} API call{apiCalls === 1 ? "" : "s"} and{" "}
            {cacheHits} cache hit{cacheHits === 1 ? "" : "s"}.
          </p>
        </div>
      </Alert>

      {notOnSaleStops.length > 0 && (
        <Alert color="warning" className="w-full">
          <div className="space-y-1 text-xs">
            <p className="font-semibold">
              Some stops are not open for booking yet:
            </p>
            <ul className="list-disc pl-4 space-y-0.5">
              {notOnSaleStops.map((stop) => (
                <li key={stop.stopIndex}>
                  {stop.city.replace(/_/g, " ")} ({stop.boardingDate}) — opens{" "}
                  <span className="font-semibold">{stop.opensOn}</span>
                </li>
              ))}
            </ul>
          </div>
        </Alert>
      )}
    </div>
  );
}
