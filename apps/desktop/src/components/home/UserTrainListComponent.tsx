import { useTrainStore } from "@/store/trainStore";
import clsx from "clsx";
import { Check, TrainFront } from "lucide-react";

export default function UserTrainListComponent() {
  const userTrainList = useTrainStore((state) => state.userTrainList);
  const setUserTrainName = useTrainStore((state) => state.setUserTrainName);
  const userTrainName = useTrainStore((state) => state.userTrainName);
  const extractTrainModel = useTrainStore((state) => state.extractTrainModel);

  return (
    <div className="w-full min-w-0 rounded-lg border border-rail-border bg-rail-surface overflow-hidden grid">
      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 border-b border-rail-border bg-rail-chrome/65 select-none">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rail-ink">
          <TrainFront size={12} className="text-nord-frost shrink-0" />
          <span>Available Trains ({userTrainList.length})</span>
        </div>
        <span className="text-[10px] text-rail-subtle">
          Click to select
        </span>
      </div>

      <div className="max-h-48 overflow-y-auto bg-rail-canvas/85">
        <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-rail-subtle bg-rail-chrome/75 border-b border-rail-border select-none">
          ▲ Start of trains
        </div>

        <div className="p-1 space-y-0.5">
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
                  "w-full text-left px-2 py-1.5 rounded flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer",
                  isSelected
                    ? "bg-nord-ocean/30 border border-nord-frost/40 text-rail-ink font-semibold"
                    : "text-rail-ink hover:bg-rail-hover"
                )}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[10px] text-rail-subtle tabular-nums w-4 shrink-0">
                    {index + 1}.
                  </span>
                  <span className="truncate">{train}</span>
                </span>
                <span className="flex items-center gap-1 shrink-0 ml-1">
                  {isFirst && (
                    <span className="text-[9px] px-1 py-0.5 rounded bg-rail-hover border border-rail-border-strong text-rail-muted uppercase font-semibold">
                      First
                    </span>
                  )}
                  {isLast && userTrainList.length > 1 && (
                    <span className="text-[9px] px-1 py-0.5 rounded bg-rail-hover border border-rail-border-strong text-rail-muted uppercase font-semibold">
                      Last
                    </span>
                  )}
                  {isSelected && (
                    <Check size={13} className="text-nord-frost" />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-rail-subtle bg-rail-chrome/75 border-t border-rail-border select-none">
          ▼ End of trains
        </div>
      </div>
    </div>
  );
}
