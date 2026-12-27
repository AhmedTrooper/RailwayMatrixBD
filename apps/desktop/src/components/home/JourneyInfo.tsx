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
        "w-full min-w-0 rounded-xl border bg-rail-canvas/70 p-2.5 flex flex-wrap items-center gap-2 text-xs",
        missingDate ? "border-amber-400/50" : "border-slate-800"
      )}
    >
      {formattedJourneyDate && (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-blue-500/15 border border-blue-400/30 px-2 py-1 text-sky-200 font-semibold tabular-nums">
          <Calendar size={12} className="shrink-0" />
          {formattedJourneyDate}
        </span>
      )}

      {userTrainName && (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-rail-raised border border-slate-700/80 px-2 py-1 text-rail-ink font-semibold min-w-0 break-words">
          <TrainFront size={12} className="text-cyan-300 shrink-0" />
          <span className="truncate">{userTrainName}</span>
        </span>
      )}

      {(originStation || destinationStation) && (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-rail-raised border border-slate-800 px-2 py-1 text-rail-ink font-medium min-w-0 flex-wrap">
          <MapPin size={12} className="text-sky-300 shrink-0" />
          <span>{originStation || "—"}</span>
          <ArrowRight size={12} className="text-rail-subtle shrink-0" />
          <span>{destinationStation || "—"}</span>
        </span>
      )}
    </div>
  );
}
