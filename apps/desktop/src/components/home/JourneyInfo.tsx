import { useJourneyStore } from "@/store/journeyStore";
import { useTrainStore } from "@/store/trainStore";
import clsx from "clsx";
import { ArrowRight, Calendar, MapPin, TrainFront } from "lucide-react";

export default function JourneyInfo() {
  const formattedJourneyDate = useJourneyStore(
    (state) => state.formattedJourneyDate
  );
  const originStation = useJourneyStore((state) => state.originStation);
  const destinationStation = useJourneyStore(
    (state) => state.destinationStation
  );
  const userTrainName = useTrainStore((state) => state.userTrainName);

  const missingDate = Boolean(userTrainName && !formattedJourneyDate);

  return (
    <div
      className={clsx(
        "w-full min-w-0 rounded-lg border bg-rail-surface px-2.5 py-2 flex flex-wrap items-center gap-1.5 text-[11px]",
        missingDate ? "border-nord-yellow/55" : "border-rail-border"
      )}
    >
      {formattedJourneyDate && (
        <span className="inline-flex items-center gap-1 rounded bg-nord-ocean/25 border border-nord-frost/30 px-1.5 py-0.5 text-nord-frost font-semibold tabular-nums">
          <Calendar size={11} className="shrink-0" />
          {formattedJourneyDate}
        </span>
      )}

      {userTrainName && (
        <span className="inline-flex items-center gap-1 rounded bg-rail-raised border border-rail-border px-1.5 py-0.5 text-rail-ink font-medium min-w-0 break-words">
          <TrainFront size={11} className="text-nord-frost shrink-0" />
          <span className="truncate">{userTrainName}</span>
        </span>
      )}

      {(originStation || destinationStation) && (
        <span className="inline-flex items-center gap-1 rounded bg-rail-raised border border-rail-border px-1.5 py-0.5 text-rail-muted font-medium min-w-0 flex-wrap">
          <MapPin size={11} className="text-nord-frost shrink-0" />
          <span>{originStation || "—"}</span>
          <ArrowRight size={11} className="text-rail-subtle shrink-0" />
          <span>{destinationStation || "—"}</span>
        </span>
      )}
    </div>
  );
}
