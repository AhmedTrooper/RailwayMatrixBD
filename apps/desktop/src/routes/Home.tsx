import CacheRefreshAdvisory from "@/components/home/CacheRefreshAdvisory";
import SegmentedRoute from "@/components/home/SegmentedRoute";
import TrainDetails from "@/components/home/TrainDetails";
import TrainForm from "@/components/home/TrainForm";
import { useAuthorizationStore } from "@/store/AuthorizationStore";
import { useJourneyStore } from "@/store/journeyStore";
import { useLayoutStore } from "@/store/layoutStore";
import { useRouteSearchStore } from "@/store/routeSearchStore";
import { useTrainStore } from "@/store/trainStore";
import { isoToRailwayDate, maxBookableIsoDate } from "@/utils/journeyDates";
import { isLoadedRouteMatchingSelection } from "@/utils/routeSelection";
import { Button } from "@heroui/react";
import clsx from "clsx";
import {
  CalendarClock,
  Check,
  KeyRound,
  Layers,
  ShieldCheck,
  Timer,
} from "lucide-react";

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
  const routeSearchResult = useRouteSearchStore((state) => state.result);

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

  const hasTrainView = hasMatchingRoute;
  const step1Done = Boolean(userTrainName);
  const step2Done = hasMatchingRoute;
  const step3Done = hasMatchingRoute && routeSearchResult?.status === "found";

  const openThroughDate = isoToRailwayDate(maxBookableIsoDate());

  const steps = [
    { num: 1, label: "Select Train", done: step1Done, active: !step1Done },
    {
      num: 2,
      label: "Load Route",
      done: step2Done,
      active: step1Done && !step2Done,
    },
    {
      num: 3,
      label: "Solve Tickets",
      done: step3Done,
      active: step2Done && !step3Done,
    },
  ];

  const capabilities = [
    {
      icon: Layers,
      title: "Minimal Segments (1–4)",
      desc: "Checks direct first, then chains up to 4 tickets with dead-end pruning.",
      tint: "text-sky-300 bg-blue-500/15 border-blue-400/25",
    },
    {
      icon: Timer,
      title: "Safe Sequential Pacing",
      desc: "1s delay (2s single retry), 10m local SQLite cache, and instant Stop.",
      tint: "text-cyan-300 bg-cyan-500/15 border-cyan-400/25",
    },
    {
      icon: ShieldCheck,
      title: "Counter + Online Split",
      desc: "Matches official bookable seats while displaying both counts distinctly.",
      tint: "text-emerald-300 bg-emerald-500/15 border-emerald-400/25",
    },
  ];

  return (
    <div className="mx-auto grid w-full max-w-[1440px] gap-4 sm:gap-5 px-2.5 sm:px-5 py-4 sm:py-6 min-w-0">
      {/* Compact Hero + Live 3-Step Workflow Stepper */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between min-w-0">
        <div className="space-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-200 max-w-full">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span className="truncate">
              Bangladesh Railway · Smart Split-Ticket Solver
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl lg:text-[28px] font-bold tracking-tight text-rail-ink leading-tight">
            Find <span className="rail-heading-gradient">Fewest-Ticket</span>{" "}
            Rail Routes
          </h1>
          <p className="hidden sm:block text-xs sm:text-sm text-rail-subtle max-w-2xl">
            Pick a train directly or search between stations to load stops,
            prune dead ends, and uncover valid seat combinations.
          </p>
        </div>

        <ol
          aria-label="Ticket search steps"
          className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0"
        >
          {steps.map((step) => (
            <li
              key={step.num}
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap",
                step.done
                  ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                  : step.active
                  ? "border-sky-400/40 bg-blue-500/15 text-sky-100 shadow-[0_0_16px_-6px_rgba(56,189,248,0.55)]"
                  : "border-slate-800 bg-rail-surface/70 text-rail-subtle"
              )}
            >
              <span
                className={clsx(
                  "inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold",
                  step.done
                    ? "bg-emerald-400 text-slate-950"
                    : step.active
                    ? "bg-sky-400 text-slate-950"
                    : "bg-slate-800 text-rail-subtle"
                )}
              >
                {step.done ? <Check size={10} strokeWidth={3} /> : step.num}
              </span>
              <span>{step.label}</span>
            </li>
          ))}
        </ol>
      </section>

      {!hasAuth && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-amber-400/35 bg-amber-500/10 backdrop-blur-md px-3.5 py-2.5 text-xs text-amber-100 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <KeyRound size={15} className="text-amber-300 shrink-0" />
            <span className="leading-snug">
              Session credentials required to load trains and search routes.
            </span>
          </div>
          <Button
            size="sm"
            variant="bordered"
            className="font-semibold shrink-0 border-amber-400/45 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25"
            onPress={handleOpenCredentials}
          >
            Open Credentials
          </Button>
        </div>
      )}

      {!hasMatchingRoute && <CacheRefreshAdvisory />}

      {hasTrainView ? (
        <div className="grid w-full min-w-0 gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] xl:items-start">
          <div className="grid w-full min-w-0 content-start gap-3">
            <TrainForm />
          </div>
          <div className="grid w-full min-w-0 content-start gap-3">
            <TrainDetails />
          </div>
          {hasMatchingRoute && (
            <div className="grid w-full min-w-0 content-start gap-3 xl:col-span-2">
              <SegmentedRoute />
            </div>
          )}
        </div>
      ) : (
        <div className="grid w-full min-w-0 gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)] lg:items-start">
          <div className="grid w-full min-w-0 content-start gap-3">
            <TrainForm />
          </div>

          {/* Balanced Bento Companion Command Deck */}
          <aside className="rail-card rounded-2xl p-4 sm:p-5 grid gap-4 min-w-0">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-800/80">
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-400/30 flex items-center justify-center text-sky-300 shrink-0 mt-0.5">
                  <CalendarClock size={16} />
                </span>
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-rail-subtle">
                    Advance Booking Window
                  </span>
                  <p className="text-sm sm:text-base font-bold text-rail-ink tabular-nums">
                    Open through {openThroughDate}
                  </p>
                </div>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-rail-muted -mt-1.5">
              Official Bangladesh Railway schedule: 10 days ahead through Dec
              28, transition freeze Dec 29–31 (max Jan 07), then 7 days ahead
              starting Jan 01, 2027.
            </p>

            <div className="grid gap-2.5">
              {capabilities.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-slate-800/90 bg-rail-canvas/65 p-3 flex items-start gap-2.5 hover:border-slate-700 transition-colors min-w-0"
                  >
                    <span
                      className={clsx(
                        "w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5",
                        item.tint
                      )}
                    >
                      <Icon size={14} />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <h3 className="text-xs font-semibold text-rail-ink">
                        {item.title}
                      </h3>
                      <p className="text-[11px] leading-relaxed text-rail-subtle">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                {[
                  { name: "Token", ok: Boolean(token) },
                  { name: "SSDK", ok: Boolean(ssdk) },
                  { name: "UUDID", ok: Boolean(uudid) },
                ].map((item) => (
                  <span
                    key={item.name}
                    className="inline-flex items-center gap-1.5 rounded-md bg-rail-canvas/80 border border-slate-800 px-2 py-0.5 text-rail-muted"
                  >
                    <span
                      className={clsx(
                        "h-1.5 w-1.5 rounded-full",
                        item.ok ? "bg-emerald-400" : "bg-amber-400"
                      )}
                    />
                    {item.name}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={handleOpenCredentials}
                className="text-xs font-semibold text-sky-300 hover:text-sky-200 underline underline-offset-4 decoration-sky-400/40 hover:decoration-sky-300 transition-colors cursor-pointer"
              >
                Manage Session
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
