import { Card, CardBody, CardHeader } from "@heroui/card";
import clsx from "clsx";
import { useRouteSearchStore } from "@/store/routeSearchStore";
import { useTrainStore } from "@/store/trainStore";
import { normalizeCity } from "@/utils/seatCacheDb";

const formatTime = (t: string | null | undefined): string | null => {
  if (!t) return null;
  const clean = t.trim().replace(/\s*BST$/i, "");
  if (!clean || clean === "---") return null;
  return clean;
};

const formatDuration = (d: string | null | undefined): string | null => {
  if (!d) return null;
  const clean = d.trim();
  if (!clean || clean === "---") return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(clean);
  if (!match) return clean;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours === 0 && minutes === 0) return null;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
};

const formatHalt = (h: string | null | undefined): string | null => {
  if (!h) return null;
  const clean = h.trim();
  if (!clean || clean === "---") return null;
  const minutes = Number(clean);
  if (!Number.isFinite(minutes) || minutes <= 0) return null;
  return `${minutes}m halt`;
};

export default function RouteInformation() {
  const userTrainRouteInformationList = useTrainStore(
    (state) => state.userTrainRouteInformationList
  );
  const stopDayOffsets = useTrainStore((state) => state.stopDayOffsets);
  const trainInformaton = useTrainStore((state) => state.trainInformaton);
  const startStation = useRouteSearchStore((state) => state.startStation);
  const endStation = useRouteSearchStore((state) => state.endStation);

  const len = userTrainRouteInformationList.length;
  if (len === 0) return null;

  const startIdx = startStation
    ? userTrainRouteInformationList.findIndex(
        (s) => normalizeCity(s.city) === normalizeCity(startStation)
      )
    : -1;
  const endIdx = endStation
    ? userTrainRouteInformationList.findIndex(
        (s) => normalizeCity(s.city) === normalizeCity(endStation)
      )
    : -1;
  const hasValidRange = startIdx >= 0 && endIdx > startIdx;
  const totalDuration = formatDuration(trainInformaton?.total_duration);

  return (
    <Card className="w-full min-w-0 rail-card rounded-2xl">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-800/80">
        <span className="font-bold text-sm sm:text-base text-rail-ink">
          Full Train Route
        </span>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="px-2 py-0.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-sky-300 font-semibold">
            {len} stops
          </span>
          {totalDuration && (
            <span className="px-2 py-0.5 rounded-full bg-rail-raised border border-slate-700/80 text-rail-muted font-medium tabular-nums">
              {totalDuration} total
            </span>
          )}
        </div>
      </CardHeader>

      <CardBody className="p-0">
        <div className="px-4 py-1 text-[10px] font-semibold uppercase tracking-wider text-rail-subtle border-b border-slate-800/80 bg-rail-chrome/65">
          ▲ Start of route
        </div>
        <ul className="max-h-[min(420px,58vh)] overflow-y-auto px-4 py-2">
          {userTrainRouteInformationList.map((route, index) => {
            const isFirst = index === 0;
            const isLast = index === len - 1;
            const isSelectedStart = hasValidRange && index === startIdx;
            const isSelectedEnd = hasValidRange && index === endIdx;
            const inSelectedRange =
              hasValidRange && index >= startIdx && index <= endIdx;
            const upperLineHighlighted =
              hasValidRange && index > startIdx && index <= endIdx;
            const lowerLineHighlighted =
              hasValidRange && index >= startIdx && index < endIdx;

            const dayOffset = stopDayOffsets?.[index] ?? 0;
            const arr = formatTime(route.arrival_time);
            const dep = formatTime(route.departure_time);
            const halt = formatHalt(route.halt);
            const duration = formatDuration(route.duration);

            return (
              <li
                key={`${route.city}-${index}`}
                className="relative flex items-stretch gap-2.5 sm:gap-3"
              >
                {/* Left vertical railway track rail */}
                <div className="flex flex-col items-center w-4 shrink-0">
                  <div
                    className={clsx(
                      "w-0.5 flex-1",
                      isFirst
                        ? "bg-transparent"
                        : upperLineHighlighted
                        ? "bg-gradient-to-b from-blue-500 to-cyan-400"
                        : "bg-slate-700"
                    )}
                  />
                  <div
                    className={clsx(
                      "w-3 h-3 rounded-full border-2 shrink-0",
                      isFirst
                        ? "bg-blue-500 border-sky-300"
                        : isLast
                        ? "bg-emerald-500 border-emerald-200"
                        : isSelectedStart || isSelectedEnd
                        ? "bg-cyan-400 border-cyan-100 ring-2 ring-cyan-400/35"
                        : inSelectedRange
                        ? "bg-rail-surface border-blue-400"
                        : "bg-rail-surface border-slate-500"
                    )}
                  />
                  <div
                    className={clsx(
                      "w-0.5 flex-1",
                      isLast
                        ? "bg-transparent"
                        : lowerLineHighlighted
                        ? "bg-gradient-to-b from-blue-500 to-cyan-400"
                        : "bg-slate-700"
                    )}
                  />
                </div>

                {/* Stop details row */}
                <div
                  className={clsx(
                    "flex-1 min-w-0 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 py-2",
                    !isLast && "border-b border-slate-800/70"
                  )}
                >
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="text-[11px] font-medium text-rail-subtle tabular-nums w-5 shrink-0">
                      {index + 1}.
                    </span>
                    <span
                      className={clsx(
                        "text-xs sm:text-sm break-words",
                        isFirst || isLast || isSelectedStart || isSelectedEnd
                          ? "font-bold text-rail-ink"
                          : "font-medium text-rail-muted"
                      )}
                    >
                      {route.city.replace(/_/g, " ")}
                    </span>

                    {isFirst && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-blue-500/20 border border-blue-400/30 text-sky-200">
                        Origin
                      </span>
                    )}
                    {isLast && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-200">
                        Terminus
                      </span>
                    )}
                    {isSelectedStart && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-200">
                        Selected Start
                      </span>
                    )}
                    {isSelectedEnd && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-200">
                        Selected Dest
                      </span>
                    )}
                    {dayOffset > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-amber-500/15 border border-amber-400/30 text-amber-200">
                        +{dayOffset}d
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1 text-[11px] tabular-nums">
                    {arr && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/12 border border-emerald-400/25 text-emerald-200">
                        Arr {arr}
                      </span>
                    )}
                    {dep && (
                      <span className="px-1.5 py-0.5 rounded bg-blue-500/15 border border-blue-400/25 text-sky-200">
                        Dep {dep}
                      </span>
                    )}
                    {halt && (
                      <span className="px-1.5 py-0.5 rounded bg-rail-raised border border-slate-700/70 text-rail-muted">
                        {halt}
                      </span>
                    )}
                    {duration && (
                      <span className="px-1.5 py-0.5 rounded bg-rail-raised border border-slate-700/70 text-rail-muted">
                        +{duration}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="px-4 py-1 text-[10px] font-semibold uppercase tracking-wider text-rail-subtle border-t border-slate-800/80 bg-rail-chrome/65">
          ▼ End of route
        </div>
      </CardBody>
    </Card>
  );
}
