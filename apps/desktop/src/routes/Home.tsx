import CacheRefreshAdvisory from "@/components/home/CacheRefreshAdvisory";
import SegmentedRoute from "@/components/home/SegmentedRoute";
import TrainDetails from "@/components/home/TrainDetails";
import TrainForm from "@/components/home/TrainForm";
import { useAuthorizationStore } from "@/store/AuthorizationStore";
import { useJourneyStore } from "@/store/journeyStore";
import { useLayoutStore } from "@/store/layoutStore";
import { useTrainStore } from "@/store/trainStore";
import { isoToRailwayDate, maxBookableIsoDate } from "@/utils/journeyDates";
import { isLoadedRouteMatchingSelection } from "@/utils/routeSelection";
import { Button } from "@heroui/react";
import clsx from "clsx";
import { CalendarClock, KeyRound, Route } from "lucide-react";

export default function Home() {
  const routeList = useTrainStore((state) => state.routeList);
  const userTrainName = useTrainStore((state) => state.userTrainName);
  const userTrainModel = useTrainStore((state) => state.userTrainModel);
  const loadedRouteTrainModel = useTrainStore(
    (state) => state.loadedRouteTrainModel
  );
  const loadedRouteTrainName = useTrainStore(
    (state) => state.loadedRouteTrainName
  );
  const loadedRouteDate = useTrainStore((state) => state.loadedRouteDate);
  const journeyDate = useJourneyStore((state) => state.journeyDate);

  const token = useAuthorizationStore((state) => state.token);
  const ssdk = useAuthorizationStore((state) => state.ssdk);
  const uudid = useAuthorizationStore((state) => state.uudid);
  const hasAuth = Boolean(token && ssdk && uudid);

  const setSidebarOpen = useLayoutStore((state) => state.setSidebarOpen);
  const setMobileMenuOpen = useLayoutStore((state) => state.setMobileMenuOpen);

  const handleOpenCredentials = () => {
    if (window.matchMedia("(min-width: 768px)").matches) {
      setSidebarOpen(true);
    } else {
      setMobileMenuOpen(true);
    }
  };

  const hasMatchingRoute = isLoadedRouteMatchingSelection({
    userTrainModel,
    userTrainName,
    journeyDate,
    routeList,
    loadedRouteTrainModel,
    loadedRouteTrainName,
    loadedRouteDate,
  });

  const openThroughDate = isoToRailwayDate(maxBookableIsoDate());

  const workspaceSpecs = [
    {
      label: "Advance Window",
      value: `Open through ${openThroughDate}`,
      meta: "10d through Dec 28 · Dec 29–31 freeze · 7d from Jan 01, 2027",
    },
    {
      label: "Search Strategy",
      value: "Sequential 1–4 tickets",
      meta: "Direct first, dead-end pruning, 1s pacing (2s single retry), instant Stop",
    },
    {
      label: "Seat Accounting",
      value: "Counter + Online split",
      meta: "10-minute local SQLite cache · shows Total, Online, and Counter counts",
    },
  ];

  return (
    <div className="flex-1 w-full min-w-0 min-h-0 flex flex-col lg:flex-row lg:overflow-hidden">
      {/* Left macOS Inspector Pane: Trip Setup + Loaded Train Schedule */}
      <aside
        aria-label="Trip and train inspector"
        className="w-full lg:w-[368px] xl:w-[404px] 2xl:w-[430px] shrink-0 border-b lg:border-b-0 lg:border-r border-rail-border bg-rail-chrome lg:overflow-y-auto min-w-0"
      >
        <div className="p-3 sm:p-4 grid gap-3.5 min-w-0">
          {!hasAuth && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-nord-yellow/35 bg-nord-yellow/10 px-3 py-2 text-xs text-nord-yellow min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <KeyRound size={14} className="text-nord-yellow shrink-0" />
                <span className="leading-snug text-[11px] text-rail-ink">
                  Credentials required to query trains.
                </span>
              </div>
              <Button
                size="sm"
                variant="bordered"
                className="h-7 text-[11px] font-semibold shrink-0 rounded-md border-nord-yellow/40 bg-nord-yellow/15 text-nord-yellow hover:bg-nord-yellow/25"
                onPress={handleOpenCredentials}
              >
                Setup
              </Button>
            </div>
          )}

          <TrainForm />

          {hasMatchingRoute && (
            <div className="pt-3 border-t border-rail-border min-w-0">
              <TrainDetails />
            </div>
          )}
        </div>
      </aside>

      {/* Right Primary Native Workspace Canvas */}
      <section
        aria-label="Ticket solver workspace"
        className="flex-1 min-w-0 min-h-0 lg:overflow-y-auto bg-rail-canvas"
      >
        <div className="w-full max-w-[1440px] mx-auto p-3 sm:p-4 lg:p-5 grid gap-4 min-w-0">
          {!hasMatchingRoute ? (
            <>
              <CacheRefreshAdvisory />

              {/* Native macOS-style Empty Workspace State + System Overview Table */}
              <div className="rounded-lg border border-rail-border bg-rail-surface overflow-hidden min-w-0">
                <div className="px-4 py-6 sm:py-8 flex flex-col items-center text-center gap-2.5 border-b border-rail-border">
                  <span className="h-10 w-10 rounded-lg bg-rail-raised border border-rail-border-strong flex items-center justify-center text-nord-frost">
                    <Route size={18} />
                  </span>
                  <div className="space-y-1 max-w-md">
                    <h1 className="text-sm sm:text-[15px] font-semibold text-rail-ink tracking-tight">
                      No train route loaded
                    </h1>
                    <p className="text-xs text-rail-subtle leading-relaxed">
                      Choose a corridor and date or pick a train directly in the
                      inspector panel, then click{" "}
                      <span className="text-rail-muted font-medium">
                        Load Train Route
                      </span>{" "}
                      to inspect stops and solve split tickets.
                    </p>
                  </div>
                </div>

                {/* Native Key-Value System Inspector Rows */}
                <div className="divide-y divide-rail-border text-xs">
                  {workspaceSpecs.map((row) => (
                    <div
                      key={row.label}
                      className="px-4 py-2.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 min-w-0"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-rail-subtle">
                          {row.label}
                        </span>
                        <p className="text-[11px] text-rail-subtle leading-snug mt-0.5">
                          {row.meta}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-rail-ink tabular-nums shrink-0">
                        {row.value}
                      </span>
                    </div>
                  ))}

                  <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-rail-chrome/65">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 text-rail-subtle font-medium">
                        <CalendarClock size={12} className="text-nord-frost" />
                        Session:
                      </span>
                      {[
                        { name: "Token", ok: Boolean(token) },
                        { name: "SSDK", ok: Boolean(ssdk) },
                        { name: "UUDID", ok: Boolean(uudid) },
                      ].map((item) => (
                        <span
                          key={item.name}
                          className="inline-flex items-center gap-1.5 rounded bg-rail-canvas border border-rail-border px-1.5 py-0.5 text-rail-muted"
                        >
                          <span
                            className={clsx(
                              "h-1.5 w-1.5 rounded-full",
                              item.ok ? "bg-nord-green" : "bg-nord-yellow"
                            )}
                          />
                          {item.name}
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenCredentials}
                      className="text-[11px] font-medium text-nord-frost hover:text-nord-teal transition-colors cursor-pointer"
                    >
                      Manage Session
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <SegmentedRoute />
          )}
        </div>
      </section>
    </div>
  );
}
