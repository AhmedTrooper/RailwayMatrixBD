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
  "border-l-nord-ocean",
  "border-l-nord-frost",
  "border-l-nord-green",
  "border-l-nord-yellow",
];

const BADGE_COLORS = [
  "bg-nord-ocean/25 border border-nord-ice/40 text-nord-frost",
  "bg-nord-teal/15 border border-nord-teal/40 text-nord-teal",
  "bg-nord-green/15 border border-nord-green/35 text-nord-green",
  "bg-nord-yellow/15 border border-nord-yellow/35 text-nord-yellow",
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
        className="w-full min-w-0 rounded-lg border border-nord-yellow/35 bg-nord-yellow/10 px-3 py-2 flex items-start gap-2 text-[11px] leading-relaxed text-rail-muted"
      >
        <CalendarClock size={14} className="mt-0.5 shrink-0 text-nord-yellow" />
        <p className="min-w-0 break-words">
          <span className="font-semibold text-nord-yellow">
            {hasOvernightNextDay
              ? "Overnight date split detected:"
              : "Before completing payment:"}
          </span>{" "}
          eTicket opens <span className="font-semibold text-rail-ink">all trains</span>{" "}
          for each station pair &amp; date — scroll to{" "}
          <span className="font-semibold text-nord-frost">
            {trainName || "your chosen train"}
          </span>{" "}
          and verify the exact{" "}
          <span className="font-semibold text-nord-yellow">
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
              "w-full min-w-0 text-left rail-card rail-card-interactive rounded-lg border-l-[3px] transition-opacity",
              CARD_ACCENTS[index % CARD_ACCENTS.length],
              isSelected && "ring-1 ring-nord-frost/75",
              isDimmed && "opacity-55"
            )}
          >
            <CardHeader
              onClick={() => onSelectSegment(isSelected ? null : index)}
              className="flex flex-wrap items-center justify-between gap-2 px-3.5 pt-3 pb-2 border-b border-rail-border bg-rail-chrome/55 cursor-pointer hover:bg-rail-hover/50 transition-colors"
            >
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span
                  className={clsx(
                    "px-1.5 py-0.5 text-[10px] font-bold rounded shrink-0",
                    BADGE_COLORS[index % BADGE_COLORS.length]
                  )}
                >
                  Ticket #{index + 1}
                </span>
                <span className="font-semibold text-xs sm:text-sm text-rail-ink flex flex-wrap items-center gap-1 min-w-0 break-words">
                  <span>{seg.fromCity.replace(/_/g, " ")}</span>
                  <ArrowRight size={13} className="text-rail-subtle shrink-0" />
                  <span>{seg.toCity.replace(/_/g, " ")}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {trainName && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-nord-ocean/25 border border-nord-frost/35 text-nord-frost font-semibold max-w-full truncate">
                    <TrainFront size={11} className="shrink-0" />
                    <span className="truncate">{trainName}</span>
                  </span>
                )}
                <span className="px-2 py-0.5 rounded bg-rail-raised border border-rail-border-strong text-rail-muted font-medium tabular-nums">
                  {apiDate}
                </span>
                {isNextDay && (
                  <span className="px-2 py-0.5 rounded-full bg-nord-yellow/15 border border-nord-yellow/35 text-nord-yellow font-semibold">
                    Next Day
                  </span>
                )}
                {seg.travelTime && (
                  <span className="px-2 py-0.5 rounded bg-rail-raised border border-rail-border-strong text-rail-muted tabular-nums">
                    {seg.travelTime}
                  </span>
                )}
                <span
                  className={clsx(
                    "px-2 py-0.5 rounded-full font-semibold",
                    seg.fromCache
                      ? "bg-nord-yellow/15 border border-nord-yellow/35 text-nord-yellow"
                      : "bg-nord-green/15 border border-nord-green/35 text-nord-green"
                  )}
                >
                  {seg.fromCache ? "Cached" : "Live"}
                </span>
              </div>
            </CardHeader>

            <CardBody className="px-3.5 pt-2.5 pb-3 gap-2.5">
              {(seg.departureDateTime || seg.arrivalDateTime) && (
                <p className="text-[11px] text-rail-muted tabular-nums">
                  {seg.departureDateTime || "?"} → {seg.arrivalDateTime || "?"}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                {visibleSeats.map((seat) => {
                  const online = seat.seat_counts?.online ?? 0;
                  const offline = seat.seat_counts?.offline ?? 0;
                  const total = online + offline;
                  const totalFare = Number(seat.fare) + Number(seat.vat_amount);

                  return (
                    <div
                      key={seat.type}
                      className="rounded-md border border-rail-border bg-rail-canvas hover:border-nord-frost/50 transition-colors p-2.5 flex flex-col justify-between gap-2 min-w-0"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="font-semibold text-xs text-rail-ink">
                            {seat.type}
                          </span>
                          <span className="font-semibold text-xs text-nord-frost tabular-nums">
                            {totalFare} TK
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1 text-[10px] tabular-nums">
                          <span className="px-1.5 py-0.5 rounded font-semibold bg-nord-green/15 text-nord-green border border-nord-green/30">
                            Total: {total}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-nord-ocean/25 text-nord-frost border border-nord-ice/35 font-medium">
                            Online: {online}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-rail-raised border border-rail-border text-rail-muted font-medium">
                            Counter: {offline}
                          </span>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        className="w-full h-8 text-xs font-semibold rounded-md rail-btn-gradient"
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
