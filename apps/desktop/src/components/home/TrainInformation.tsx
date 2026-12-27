import { useEffect } from "react";
import { Card, CardBody, CardHeader } from "@heroui/card";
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
    <Card className="w-full min-w-0 rail-card rounded-2xl">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3.5 pb-2.5 border-b border-slate-800/80">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-400/30 flex items-center justify-center text-sky-300 shrink-0">
            <TrainFront size={14} />
          </span>
          <span className="font-bold text-sm sm:text-base text-rail-ink truncate">
            {trainInformaton.train_name}
          </span>
        </div>
        {duration && (
          <span className="inline-flex items-center gap-1 rounded-full bg-rail-raised border border-slate-700/80 px-2.5 py-0.5 text-[11px] font-medium text-rail-muted whitespace-nowrap tabular-nums">
            <Clock size={12} />
            {duration}
          </span>
        )}
      </CardHeader>

      <CardBody className="grid gap-3 p-4 text-xs">
        {!isEmpty(trainInformaton.days) && (
          <div className="grid gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              Running Days
            </span>
            <div className="flex flex-wrap gap-1.5">
              {trainInformaton.days.map((day, index) => (
                <span
                  key={`${day}-${index}`}
                  className="px-2 py-0.5 rounded-md border border-emerald-400/30 bg-emerald-500/15 text-emerald-200 font-semibold"
                >
                  {day}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-1.5">
          <span
            className={`text-[10px] font-semibold uppercase tracking-wider ${
              isEmpty(offDays) ? "text-emerald-300" : "text-rose-300"
            }`}
          >
            {isEmpty(offDays) ? "Runs Daily (No Off Day)" : "Off Day"}
          </span>
          {!isEmpty(offDays) && (
            <div className="flex flex-wrap gap-1.5">
              {offDays.map((day, index) => (
                <span
                  key={`${day}-${index}`}
                  className="px-2 py-0.5 rounded-md border border-rose-400/30 bg-rose-500/15 text-rose-200 font-semibold"
                >
                  {day}
                </span>
              ))}
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
