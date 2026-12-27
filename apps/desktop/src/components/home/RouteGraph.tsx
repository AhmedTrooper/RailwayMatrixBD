import { useEffect, useMemo, useState } from "react";
import { Button } from "@heroui/react";
import clsx from "clsx";
import { UserTrainRouteInformationList } from "@/interface/userTrainRouteInformation";
import {
  RouteSearchResult,
  getAvailableSeats,
  totalSeatCount,
} from "@/utils/routeSearchEngine";

interface RouteGraphProps {
  routeList: string[];
  routeInfoList: UserTrainRouteInformationList | [];
  startIndex: number;
  endIndex: number;
  result: RouteSearchResult;
  selectedSegmentIndex: number | null;
  onSelectSegment: (idx: number | null) => void;
}

const SEGMENT_COLORS = [
  {
    stroke: "rgb(var(--nord-ocean))",
    fill: "var(--graph-pill-0)",
    text: "rgb(var(--nord-frost))",
  },
  {
    stroke: "rgb(var(--nord-frost))",
    fill: "var(--graph-pill-1)",
    text: "rgb(var(--nord-teal))",
  },
  {
    stroke: "rgb(var(--nord-green))",
    fill: "var(--graph-pill-2)",
    text: "rgb(var(--nord-green))",
  },
  {
    stroke: "rgb(var(--nord-yellow))",
    fill: "var(--graph-pill-3)",
    text: "rgb(var(--nord-yellow))",
  },
];

const formatRelativeAge = (timestamp: number, now: number): string => {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h ago`;
};

const shortenCity = (city: string): string => {
  const clean = city.replace(/_/g, " ");
  return clean.length > 15 ? `${clean.slice(0, 14)}…` : clean;
};

const getMinAvailableFare = (
  seats: RouteSearchResult["segments"][number]["seats"]
): number | null => {
  const available = getAvailableSeats(seats);
  if (available.length === 0) return null;
  return Math.min(...available.map((s) => Number(s.fare) + Number(s.vat_amount)));
};

export default function RouteGraph({
  routeList,
  routeInfoList,
  startIndex,
  endIndex,
  result,
  selectedSegmentIndex,
  onSelectSegment,
}: RouteGraphProps) {
  const [showCheckedEdges, setShowCheckedEdges] = useState(false);
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    if (result.cacheHits === 0 || result.oldestCacheTimestamp === null) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, [result.cacheHits, result.oldestCacheTimestamp]);

  const stops = useMemo(
    () =>
      routeList.slice(startIndex, endIndex + 1).map((city, offset) => ({
        index: startIndex + offset,
        offset,
        city,
        info: routeInfoList[startIndex + offset],
      })),
    [routeList, routeInfoList, startIndex, endIndex]
  );

  if (result.status !== "found" || result.segments.length === 0) {
    return null;
  }

  const totalMinFare = result.segments.reduce((acc, seg) => {
    const fare = getMinAvailableFare(seg.seats);
    return acc + (fare ?? 0);
  }, 0);

  const pathEdgeSet = new Set(
    result.segments.map((s) => `${s.fromIndex}-${s.toIndex}`)
  );
  const transferStopSet = new Set(
    result.pathIndices.slice(1, result.pathIndices.length - 1)
  );
  const deadStopSet = new Set(result.deadStopIndices);

  const otherCheckedEdges = result.checkedEdges.filter(
    (e) =>
      !pathEdgeSet.has(`${e.fromIndex}-${e.toIndex}`) &&
      e.fromIndex >= startIndex &&
      e.toIndex <= endIndex
  );

  const stopGap = stops.length <= 5 ? 165 : stops.length <= 9 ? 132 : 112;
  const paddingX = 88;
  const trackY = 148;
  const svgWidth = Math.max(
    560,
    paddingX * 2 + Math.max(1, stops.length - 1) * stopGap
  );
  const svgHeight = showCheckedEdges ? 292 : 216;

  const getStopX = (stopIndex: number): number =>
    paddingX + (stopIndex - startIndex) * stopGap;

  return (
    <div className="w-full min-w-0 rounded-lg border border-rail-border bg-rail-surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-rail-border bg-rail-chrome/65">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm min-w-0">
          <span className="font-bold text-nord-frost">
            {result.segments.length === 1
              ? "Direct (1 ticket)"
              : `${result.segments.length}-ticket route`}
          </span>
          <span className="text-rail-subtle">•</span>
          <span className="font-semibold text-rail-ink tabular-nums">
            from {totalMinFare} TK
          </span>
          <span className="text-rail-subtle hidden sm:inline">•</span>
          <span className="text-rail-muted text-xs tabular-nums">
            {result.apiCalls} API / {result.cacheHits} cache
          </span>
          {result.cacheHits > 0 && result.oldestCacheTimestamp !== null && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-nord-yellow/15 border border-nord-yellow/35 text-nord-yellow">
              Cached {formatRelativeAge(result.oldestCacheTimestamp, now)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {selectedSegmentIndex !== null && (
            <Button
              size="sm"
              variant="flat"
              className="text-xs flex-1 sm:flex-none"
              onPress={() => onSelectSegment(null)}
            >
              Show all
            </Button>
          )}
          <Button
            size="sm"
            variant={showCheckedEdges ? "solid" : "bordered"}
            color={showCheckedEdges ? "primary" : "default"}
            className={clsx(
              "text-xs flex-1 sm:flex-none min-w-0 whitespace-normal h-auto py-1.5",
              !showCheckedEdges && "border-rail-border-strong text-rail-ink"
            )}
            onPress={() => setShowCheckedEdges((v) => !v)}
          >
            {showCheckedEdges
              ? "Hide checked"
              : `Checked edges (${otherCheckedEdges.length})`}
          </Button>
        </div>
      </div>

      <div
        data-testid="route-graph-scroller"
        className="overflow-x-auto w-full px-2 py-3"
      >
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="block mx-auto select-none"
          role="img"
          aria-label="Interactive segmented railway route graph"
        >
          {/* Base railway track */}
          <line
            x1={getStopX(startIndex)}
            y1={trackY}
            x2={getStopX(endIndex)}
            y2={trackY}
            stroke="rgb(var(--rail-border-strong))"
            strokeWidth={4}
            strokeLinecap="round"
          />

          {/* Optional explored / pruned edges beneath track */}
          {showCheckedEdges &&
            otherCheckedEdges.map((edge, idx) => {
              const x1 = getStopX(edge.fromIndex);
              const x2 = getStopX(edge.toIndex);
              const midX = (x1 + x2) / 2;
              const span = Math.max(1, edge.toIndex - edge.fromIndex);
              const drop = Math.min(115, 28 + span * 12);
              const color =
                edge.status === "available"
                  ? "rgb(var(--nord-green))"
                  : edge.status === "not_on_sale"
                  ? "rgb(var(--nord-yellow))"
                  : edge.status === "error"
                  ? "rgb(var(--nord-red))"
                  : "rgb(var(--rail-subtle))";
              const label =
                edge.status === "available"
                  ? `${edge.availableSeatTotal} seats`
                  : edge.status === "not_on_sale"
                  ? `Not on sale (opens ${edge.opensOn ?? "later"})`
                  : edge.status === "error"
                  ? "Error (not cached)"
                  : "0 seats";

              return (
                <path
                  key={`checked-${idx}`}
                  d={`M ${x1} ${trackY + 4} Q ${midX} ${trackY + drop} ${x2} ${trackY + 4}`}
                  fill="none"
                  stroke={color}
                  strokeWidth={1.6}
                  strokeDasharray="4 4"
                  opacity={0.75}
                >
                  <title>{`${edge.fromCity} → ${edge.toCity}: ${label}${edge.fromCache ? " (cached)" : ""}`}</title>
                </path>
              );
            })}

          {/* Chosen ticket segment arcs above track */}
          {result.segments.map((seg, idx) => {
            const x1 = getStopX(seg.fromIndex);
            const x2 = getStopX(seg.toIndex);
            const midX = (x1 + x2) / 2;
            const span = Math.max(1, seg.toIndex - seg.fromIndex);
            const lift = Math.min(112, 54 + span * 7);
            const controlY = trackY - lift;
            const labelY = trackY - lift * 0.54;
            const color = SEGMENT_COLORS[idx % SEGMENT_COLORS.length];
            const isSelected = selectedSegmentIndex === idx;
            const isDimmed = selectedSegmentIndex !== null && !isSelected;

            const availableSeats = getAvailableSeats(seg.seats);
            const seatTotal = availableSeats.reduce(
              (sum, s) => sum + totalSeatCount(s),
              0
            );
            const minFare = getMinAvailableFare(seg.seats);
            const pillTitle = `T${idx + 1}: ${seatTotal} seat${seatTotal === 1 ? "" : "s"}${minFare !== null ? ` · ${minFare} TK` : ""}`;
            const pillWidth = Math.max(128, pillTitle.length * 6.8 + 16);
            // Clamp pill strictly inside SVG bounds so edge segments never clip
            const pillX = Math.max(
              6,
              Math.min(svgWidth - pillWidth - 6, midX - pillWidth / 2)
            );
            const pillCenterX = pillX + pillWidth / 2;

            return (
              <g
                key={`seg-${idx}`}
                className="cursor-pointer transition-opacity"
                opacity={isDimmed ? 0.32 : 1}
                onClick={() => onSelectSegment(isSelected ? null : idx)}
              >
                <title>
                  {`Ticket #${idx + 1}: ${seg.fromCity} → ${seg.toCity} (${seatTotal} seats [Counter + Online]${seg.travelTime ? `, ${seg.travelTime}` : ""})`}
                </title>
                <path
                  d={`M ${x1} ${trackY - 4} Q ${midX} ${controlY} ${x2} ${trackY - 4}`}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={18}
                />
                <path
                  d={`M ${x1} ${trackY - 4} Q ${midX} ${controlY} ${x2} ${trackY - 4}`}
                  fill="none"
                  stroke={color.stroke}
                  strokeWidth={isSelected ? 5 : 3.5}
                  strokeLinecap="round"
                />
                <rect
                  x={pillX}
                  y={labelY - 22}
                  width={pillWidth}
                  height={seg.travelTime ? 34 : 22}
                  rx={10}
                  fill={color.fill}
                  stroke={color.stroke}
                  strokeWidth={isSelected ? 2 : 1.2}
                />
                <text
                  x={pillCenterX}
                  y={labelY - 7}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={700}
                  fill={color.text}
                >
                  {pillTitle}
                </text>
                {seg.travelTime && (
                  <text
                    x={pillCenterX}
                    y={labelY + 6}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontWeight={500}
                    fill={color.text}
                  >
                    {seg.travelTime}
                  </text>
                )}
              </g>
            );
          })}

          {/* Station nodes */}
          {stops.map((stop) => {
            const x = getStopX(stop.index);
            const isStart = stop.index === startIndex;
            const isEnd = stop.index === endIndex;
            const isTransfer = transferStopSet.has(stop.index);
            const isDead = deadStopSet.has(stop.index);
            const isKeyStop = isStart || isEnd || isTransfer;

            const fill = isStart
              ? "rgb(var(--nord-ocean))"
              : isEnd
              ? "rgb(var(--nord-green))"
              : isTransfer
              ? "rgb(var(--nord-frost))"
              : isDead
              ? "rgb(var(--rail-border-strong))"
              : "rgb(var(--rail-canvas))";
            const stroke = isStart
              ? "rgb(var(--nord-frost))"
              : isEnd
              ? "rgb(var(--rail-ink))"
              : isTransfer
              ? "rgb(var(--rail-ink))"
              : "rgb(var(--rail-subtle))";

            const timeLabel = isStart
              ? stop.info?.departure_time
              : isEnd
              ? stop.info?.arrival_time
              : stop.info?.departure_time || stop.info?.arrival_time;

            return (
              <g key={`stop-${stop.index}`}>
                <title>
                  {`${stop.city}${timeLabel ? ` (${timeLabel})` : ""}${isTransfer ? " — Transfer stop" : isDead ? " — Dead end (cannot reach destination)" : ""}`}
                </title>
                <circle
                  cx={x}
                  cy={trackY}
                  r={isKeyStop ? 9 : 4.5}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isKeyStop ? 2.5 : 1.5}
                />
                <text
                  x={x}
                  y={trackY + (isKeyStop ? 26 : 22)}
                  textAnchor="middle"
                  fontSize={isKeyStop ? 11.5 : 9.5}
                  fontWeight={isKeyStop ? 700 : 500}
                  style={{ paintOrder: "stroke" }}
                  stroke="rgb(var(--rail-surface))"
                  strokeWidth={4}
                  strokeLinejoin="round"
                  className={clsx(
                    isKeyStop ? "fill-rail-ink" : "fill-rail-muted"
                  )}
                >
                  {shortenCity(stop.city)}
                </text>
                {timeLabel && isKeyStop && (
                  <text
                    x={x}
                    y={trackY + 40}
                    textAnchor="middle"
                    fontSize={9.5}
                    style={{ paintOrder: "stroke" }}
                    stroke="rgb(var(--rail-surface))"
                    strokeWidth={3.5}
                    strokeLinejoin="round"
                    className="fill-rail-muted"
                  >
                    {timeLabel.replace(/\s*BST$/i, "")}
                  </text>
                )}
                {isStart && (
                  <text
                    x={x}
                    y={trackY + 53}
                    textAnchor="middle"
                    fontSize={9}
                    fontWeight={700}
                    fill="rgb(var(--nord-frost))"
                  >
                    START
                  </text>
                )}
                {isEnd && (
                  <text
                    x={x}
                    y={trackY + 53}
                    textAnchor="middle"
                    fontSize={9}
                    fontWeight={700}
                    fill="rgb(var(--nord-green))"
                  >
                    DEST
                  </text>
                )}
                {isTransfer && (
                  <text
                    x={x}
                    y={trackY + 53}
                    textAnchor="middle"
                    fontSize={9}
                    fontWeight={700}
                    fill="rgb(var(--nord-teal))"
                  >
                    TRANSFER
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 border-t border-rail-border text-[11px] text-rail-muted">
        <span>
          Click any ticket arc or header below to focus. Scroll sideways on
          small screens →
        </span>
        {showCheckedEdges && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="inline-block w-3 border-t-2 border-dashed border-nord-green" />
              Seats available
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-3 border-t-2 border-dashed border-rail-subtle" />
              0 seats
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-3 border-t-2 border-dashed border-nord-yellow" />
              Not on sale yet
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
