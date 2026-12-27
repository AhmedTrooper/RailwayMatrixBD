import { useTrainStore } from "@/store/trainStore";
import clsx from "clsx";
import { Check, TrainFront } from "lucide-react";

export default function UserTrainListComponent() {
  const userTrainList = useTrainStore((state) => state.userTrainList);
  const setUserTrainName = useTrainStore((state) => state.setUserTrainName);
  const userTrainName = useTrainStore((state) => state.userTrainName);
  const extractTrainModel = useTrainStore((state) => state.extractTrainModel);

  return (
    <div className="w-full min-w-0 rounded-xl border border-slate-800 bg-rail-canvas/75 p-2.5 sm:p-3 grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-rail-ink">
          <TrainFront size={14} className="text-sky-300 shrink-0" />
          <span>Available Trains ({userTrainList.length})</span>
        </div>
        <span className="text-[10px] uppercase tracking-wider text-rail-subtle font-semibold">
          Click to select
        </span>
      </div>

      <div className="max-h-52 overflow-y-auto rounded-lg border border-slate-800 bg-rail-canvas/70">
        <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-rail-subtle bg-rail-raised/90 border-b border-slate-800 select-none">
          ▲ Start of trains
        </div>

        <div className="p-1.5 space-y-1">
          {userTrainList.map((train, index) => {
            const isSelected = userTrainName === train;
            const isFirst = index === 0;
            const isLast = index === userTrainList.length - 1;
            return (
              <button
                key={`${train}-${index}`}
                type="button"
                onClick={() => {
                  setUserTrainName(train);
                  extractTrainModel(train);
                }}
                className={clsx(
                  "w-full text-left px-2.5 py-2 rounded-md flex items-center justify-between gap-2 text-xs sm:text-sm transition-colors cursor-pointer",
                  isSelected
                    ? "bg-blue-500/15 border border-blue-400/35 text-sky-200 font-semibold"
                    : "text-rail-ink hover:bg-rail-hover/85"
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="text-[10px] text-rail-subtle tabular-nums w-4 shrink-0">
                    {index + 1}.
                  </span>
                  <span className="truncate">{train}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0 ml-2">
                  {isFirst && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-rail-hover border border-slate-700 text-rail-muted uppercase font-semibold">
                      First
                    </span>
                  )}
                  {isLast && userTrainList.length > 1 && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-rail-hover border border-slate-700 text-rail-muted uppercase font-semibold">
                      Last
                    </span>
                  )}
                  {isSelected && (
                    <Check size={14} className="text-sky-300" />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-rail-subtle bg-rail-raised/90 border-t border-slate-800 select-none">
          ▼ End of trains
        </div>
      </div>
    </div>
  );
}
