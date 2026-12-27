import { useEffect, useState } from "react";
import { Button } from "@heroui/react";
import clsx from "clsx";
import { AlertTriangle, CalendarClock, Info, RefreshCw } from "lucide-react";
import { RECOMMEND_FORCE_REFRESH_MS } from "@/utils/seatCacheDb";

interface CacheRefreshAdvisoryProps {
  oldestCacheTimestamp?: number | null;
  canForceRefresh?: boolean;
  onForceRefresh?: () => void;
}

export default function CacheRefreshAdvisory({
  oldestCacheTimestamp = null,
  canForceRefresh = false,
  onForceRefresh,
}: CacheRefreshAdvisoryProps) {
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    if (oldestCacheTimestamp == null) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, [oldestCacheTimestamp]);

  const cacheAgeMs =
    oldestCacheTimestamp != null
      ? Math.max(0, now - oldestCacheTimestamp)
      : null;
  const isStale5Min =
    cacheAgeMs !== null && cacheAgeMs >= RECOMMEND_FORCE_REFRESH_MS;
  const ageMinutes =
    cacheAgeMs !== null ? Math.floor(cacheAgeMs / 60_000) : null;

  return (
    <div
      role="note"
      data-testid="cache-refresh-advisory"
      className={clsx(
        "w-full min-w-0 rounded-lg border px-3 py-2.5 grid grid-cols-1 xl:grid-cols-2 gap-2.5 text-xs",
        isStale5Min
          ? "border-nord-yellow/40 bg-nord-yellow/10 text-rail-ink"
          : "border-rail-border bg-rail-surface text-rail-ink"
      )}
    >
      {/* 1. 10-minute route cache & 5-minute Force Refresh guidance */}
      <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
        <div className="flex items-start gap-2 min-w-0 flex-1">
          <span
            className={clsx(
              "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border",
              isStale5Min
                ? "border-nord-yellow/40 bg-nord-yellow/15 text-nord-yellow"
                : "border-nord-frost/35 bg-nord-ocean/20 text-nord-frost"
            )}
          >
            {isStale5Min ? <AlertTriangle size={12} /> : <Info size={12} />}
          </span>
          <div className="min-w-0 space-y-0.5 break-words">
            <p
              className={clsx(
                "text-[11px] font-semibold leading-snug",
                isStale5Min ? "text-nord-yellow" : "text-rail-ink"
              )}
            >
              {isStale5Min
                ? `Force Refresh Recommended (cached ${ageMinutes}m ago — over 5 minutes)`
                : "10-Minute Route Cache · Force Refresh Tip"}
            </p>
            <p
              className={clsx(
                "text-[11px] leading-relaxed",
                isStale5Min ? "text-rail-muted" : "text-rail-subtle"
              )}
            >
              {isStale5Min
                ? "Cached data (kept for 10 minutes) is usually accurate, but because this route hasn't been refreshed in the last 5 minutes, running 1 Force Refresh is recommended for the best live seat accuracy."
                : "Cached results expire after 10 minutes and are accurate most of the time. For best live accuracy, 1 Force Refresh is recommended — especially if not called in the last 5 minutes."}
            </p>
          </div>
        </div>

        {isStale5Min && onForceRefresh && (
          <Button
            size="sm"
            variant="bordered"
            className="h-7 shrink-0 rounded-md text-[11px] font-semibold border-nord-yellow/45 bg-nord-yellow/15 text-nord-yellow hover:bg-nord-yellow/25"
            startContent={<RefreshCw size={12} />}
            isDisabled={!canForceRefresh}
            onPress={onForceRefresh}
          >
            Force Refresh
          </Button>
        )}
      </div>

      {/* 2. Permanent Date, AM/PM & Journey Portion Verification Warning */}
      <div
        data-testid="date-verification-advisory"
        className={clsx(
          "flex items-start gap-2 min-w-0 border-t pt-2.5 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-3",
          isStale5Min ? "border-nord-yellow/25" : "border-rail-border"
        )}
      >
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-nord-yellow/35 bg-nord-yellow/12 text-nord-yellow">
          <CalendarClock size={12} />
        </span>
        <div className="min-w-0 space-y-0.5 break-words">
          <p className="text-[11px] font-semibold leading-snug text-nord-yellow">
            Verify Date, AM/PM &amp; Journey Portion Before Buying
          </p>
          <p className="text-[11px] leading-relaxed text-rail-subtle">
            Although we try our best to keep overnight and split-segment dates
            logical, always verify the{" "}
            <span className="font-medium text-nord-yellow">
              exact date, AM/PM time, train number, and From → To portion
            </span>{" "}
            on the official site before paying.{" "}
            <span className="font-medium text-nord-yellow">
              What can happen:
            </span>{" "}
            on late-night or midnight-crossing trains, a 1-day shift
            (previous/next day&apos;s run) or AM/PM mix-up can cause you to buy
            a ticket for another day or the wrong journey portion.
          </p>
        </div>
      </div>
    </div>
  );
}
