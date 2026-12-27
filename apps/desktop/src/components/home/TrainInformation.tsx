import { useEffect } from "react";
import { Clock, TrainFront } from "lucide-react";
import { isEmpty } from "lodash";
import { useTrainStore } from "@/store/trainStore";

const formatTotalDuration = (d: string | null | undefined): string | null => {
  if (!d) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(d.trim());
  if (!match) return d;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
};

export default function TrainInformation() {
  const trainInformaton = useTrainStore((state) => state.trainInformaton);
  const calculateOffDays = useTrainStore((state) => state.calculateOffDays);
  const offDays = useTrainStore((state) => state.offDays);

  useEffect(() => {
    if (trainInformaton) {
      calculateOffDays();
    }
  }, [trainInformaton, calculateOffDays]);

  if (!trainInformaton) return null;

  const duration = formatTotalDuration(trainInformaton.total_duration);

  return (
    <div className="w-full min-w-0 rounded-lg border border-rail-border bg-rail-surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-rail-border bg-rail-chrome/65">
        <div className="flex items-center gap-1.5 min-w-0">
          <TrainFront size={13} className="text-nord-frost shrink-0" />
          <span className="font-semibold text-xs text-rail-ink truncate">
            {trainInformaton.train_name}
          </span>
        </div>
        {duration && (
          <span className="inline-flex items-center gap-1 rounded bg-rail-raised border border-rail-border px-1.5 py-0.5 text-[10px] font-medium text-rail-muted whitespace-nowrap tabular-nums">
            <Clock size={10} />
            {duration}
          </span>
        )}
      </div>

      <div className="grid gap-2.5 p-3 text-xs">
        {!isEmpty(trainInformaton.days) && (
          <div className="grid gap-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-rail-subtle">
              Running Days
            </span>
            <div className="flex flex-wrap gap-1">
              {trainInformaton.days.map((day, index) => (
                <span
                  key={`${day}-${index}`}
                  className="px-1.5 py-0.5 rounded border border-nord-green/30 bg-nord-green/12 text-nord-green text-[10px] font-semibold"
                >
                  {day}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-1">
          <span
            className={`text-[10px] font-semibold uppercase tracking-wider ${
              isEmpty(offDays) ? "text-nord-green" : "text-nord-red"
            }`}
          >
            {isEmpty(offDays) ? "Runs Daily (No Off Day)" : "Off Day"}
          </span>
          {!isEmpty(offDays) && (
            <div className="flex flex-wrap gap-1">
              {offDays.map((day, index) => (
                <span
                  key={`${day}-${index}`}
                  className="px-1.5 py-0.5 rounded border border-nord-red/35 bg-nord-red/12 text-nord-red text-[10px] font-semibold"
                >
                  {day}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
