import { Card, CardBody, CardHeader } from "@heroui/card";
import { Button } from "@heroui/react";
import clsx from "clsx";
import { ArrowRight, CalendarClock, ExternalLink, TrainFront } from "lucide-react";
import { openExternalUrl } from "@/utils/http";
import { isoToRailwayDate } from "@/utils/journeyDates";
import { RouteSegmentResult } from "@/utils/routeSearchEngine";

interface SegmentedRouteListProps {
  trainName: string | null;
  segments: RouteSegmentResult[];
  selectedSegmentIndex: number | null;
  onSelectSegment: (idx: number | null) => void;
}

const CARD_ACCENTS = [
  "border-l-blue-500",
  "border-l-cyan-400",
  "border-l-emerald-500",
  "border-l-amber-400",
];

const BADGE_COLORS = [
  "bg-blue-500/15 border border-blue-400/35 text-sky-200",
  "bg-cyan-500/15 border border-cyan-400/35 text-cyan-200",
  "bg-emerald-500/15 border border-emerald-400/35 text-emerald-200",
  "bg-amber-500/15 border border-amber-400/35 text-amber-200",
];

export default function SegmentedRouteList({
  trainName,
  segments,
  selectedSegmentIndex,
  onSelectSegment,
}: SegmentedRouteListProps) {
  const hasOvernightNextDay = segments.some(
    (seg, idx) =>
      idx > 0 &&
      Boolean(segments[0]?.boardingDate) &&
      seg.boardingDate > segments[0].boardingDate
  );

  return (
    <div className="grid w-full min-w-0 gap-3">
      <div
        role="note"
        data-testid="ticket-date-verify-banner"
        className="w-full min-w-0 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 flex items-start gap-2 text-[11px] leading-relaxed text-amber-100/95"
      >
        <CalendarClock size={14} className="mt-0.5 shrink-0 text-amber-300" />
        <p className="min-w-0 break-words">
          <span className="font-semibold text-amber-200">
            {hasOvernightNextDay
              ? "Overnight date split detected:"
              : "Before completing payment:"}
          </span>{" "}
          eTicket opens <span className="font-semibold text-amber-100">all trains</span>{" "}
          for each station pair &amp; date — scroll to{" "}
          <span className="font-semibold text-sky-200">
            {trainName || "your chosen train"}
          </span>{" "}
          and verify the exact{" "}
          <span className="font-semibold text-amber-100">
            journey date, AM/PM departure, and From → To portion
          </span>{" "}
          so you don&apos;t accidentally book another train, another day&apos;s
          run, or the wrong segment.
        </p>
      </div>

      {segments.map((seg, index) => {
        const isSelected = selectedSegmentIndex === index;
        const isDimmed = selectedSegmentIndex !== null && !isSelected;
        const apiDate = isoToRailwayDate(seg.boardingDate);
        const isNextDay =
          index > 0 &&
          Boolean(segments[0]?.boardingDate) &&
          seg.boardingDate > segments[0].boardingDate;
        const visibleSeats = [...seg.seats]
          .filter(
            (seat) =>
              (seat.seat_counts?.online ?? 0) > 0 ||
              (seat.seat_counts?.offline ?? 0) > 0
          )
          .sort(
            (a, b) =>
              Number(a.fare) +
              a.vat_amount -
              (Number(b.fare) + b.vat_amount)
          );

        return (
          <Card
            key={`${seg.fromIndex}-${seg.toIndex}`}
            className={clsx(
              "w-full min-w-0 text-left rail-card rail-card-interactive rounded-2xl border-l-4 transition-opacity",
              CARD_ACCENTS[index % CARD_ACCENTS.length],
              isSelected && "ring-2 ring-blue-400/60",
              isDimmed && "opacity-55"
            )}
          >
            <CardHeader
              onClick={() => onSelectSegment(isSelected ? null : index)}
              className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3.5 pb-2 cursor-pointer hover:bg-rail-hover/40 transition-colors"
            >
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span
                  className={clsx(
                    "px-2 py-0.5 text-[11px] font-bold rounded-full shrink-0",
                    BADGE_COLORS[index % BADGE_COLORS.length]
                  )}
                >
                  Ticket #{index + 1}
                </span>
                <span className="font-bold text-sm sm:text-base text-rail-ink flex flex-wrap items-center gap-1 min-w-0 break-words">
                  <span>{seg.fromCity.replace(/_/g, " ")}</span>
                  <ArrowRight size={14} className="text-rail-subtle shrink-0" />
                  <span>{seg.toCity.replace(/_/g, " ")}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {trainName && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-500/12 border border-blue-400/30 text-sky-200 font-semibold max-w-full truncate">
                    <TrainFront size={11} className="shrink-0" />
                    <span className="truncate">{trainName}</span>
                  </span>
                )}
                <span className="px-2 py-0.5 rounded bg-rail-raised border border-slate-700/80 text-rail-muted font-medium tabular-nums">
                  {apiDate}
                </span>
                {isNextDay && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 font-semibold">
                    Next Day
                  </span>
                )}
                {seg.travelTime && (
                  <span className="px-2 py-0.5 rounded bg-rail-raised border border-slate-700/80 text-rail-muted tabular-nums">
                    {seg.travelTime}
                  </span>
                )}
                <span
                  className={clsx(
                    "px-2 py-0.5 rounded-full font-semibold",
                    seg.fromCache
                      ? "bg-amber-500/15 border border-amber-400/30 text-amber-200"
                      : "bg-emerald-500/15 border border-emerald-400/30 text-emerald-200"
                  )}
                >
                  {seg.fromCache ? "Cached" : "Live"}
                </span>
              </div>
            </CardHeader>

            <CardBody className="px-4 pt-1 pb-3.5 gap-2.5">
              {(seg.departureDateTime || seg.arrivalDateTime) && (
                <p className="text-xs text-rail-muted tabular-nums">
                  {seg.departureDateTime || "?"} → {seg.arrivalDateTime || "?"}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                {visibleSeats.map((seat) => {
                  const online = seat.seat_counts?.online ?? 0;
                  const offline = seat.seat_counts?.offline ?? 0;
                  const total = online + offline;
                  const totalFare = Number(seat.fare) + Number(seat.vat_amount);

                  return (
                    <div
                      key={seat.type}
                      className="rounded-xl border border-slate-800 bg-rail-canvas/80 hover:border-blue-400/50 transition-colors p-3 flex flex-col justify-between gap-2.5 min-w-0"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="font-bold text-sm text-rail-ink">
                            {seat.type}
                          </span>
                          <span className="font-bold text-sm text-sky-300 tabular-nums">
                            {totalFare} TK
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1 text-[11px] tabular-nums">
                          <span className="px-1.5 py-0.5 rounded font-semibold bg-emerald-500/15 text-emerald-200 border border-emerald-400/30">
                            Total: {total}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-sky-200 border border-blue-400/30 font-medium">
                            Online: {online}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-rail-raised border border-slate-700/80 text-rail-muted font-medium">
                            Counter: {offline}
                          </span>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        className="w-full font-bold rail-btn-gradient"
                        endContent={<ExternalLink size={12} />}
                        onPress={() => {
                          const buyUrl = `https://eticket.railway.gov.bd/booking/train/search?fromcity=${encodeURIComponent(seg.fromCity)}&tocity=${encodeURIComponent(seg.toCity)}&doj=${encodeURIComponent(apiDate)}&class=${encodeURIComponent(seat.type)}`;
                          void openExternalUrl(buyUrl);
                        }}
                      >
                        Buy
                      </Button>
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>
        );
      })}
    </div>
  );
}
