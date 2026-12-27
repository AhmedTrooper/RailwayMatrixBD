import { ReactNode, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import {
  Check,
  ChevronRight,
  KeyRound,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  TrainFront,
  X,
} from "lucide-react";
import { FaGithub, FaYoutube } from "react-icons/fa";
import { CiWarning } from "react-icons/ci";
import AuthorizationComponent from "@/components/home/AuthorizationComponent";
import ThemeSwitcher from "@/components/global/ThemeSwitcher";
import { useAuthorizationStore } from "@/store/AuthorizationStore";
import { useJourneyStore } from "@/store/journeyStore";
import { useLayoutStore } from "@/store/layoutStore";
import { useApplicationStore } from "@/store/ApplicationStore";
import { useRouteSearchStore } from "@/store/routeSearchStore";
import { useTrainStore } from "@/store/trainStore";
import { isTauriRuntime, openExternalUrl } from "@/utils/http";
import { isLoadedRouteMatchingSelection } from "@/utils/routeSelection";

interface AuthSidebarShellProps {
  children: ReactNode;
  hasDesktopTitlebar: boolean;
}

export default function AuthSidebarShell({
  children,
  hasDesktopTitlebar,
}: AuthSidebarShellProps) {
  const navigate = useNavigate();
  const sidebarOpen = useLayoutStore((state) => state.sidebarOpen);
  const setSidebarOpen = useLayoutStore((state) => state.setSidebarOpen);
  const toggleSidebar = useLayoutStore((state) => state.toggleSidebar);
  const mobileMenuOpen = useLayoutStore((state) => state.mobileMenuOpen);
  const setMobileMenuOpen = useLayoutStore((state) => state.setMobileMenuOpen);
  const toggleMobileMenu = useLayoutStore((state) => state.toggleMobileMenu);

  const token = useAuthorizationStore((state) => state.token);
  const ssdk = useAuthorizationStore((state) => state.ssdk);
  const uudid = useAuthorizationStore((state) => state.uudid);
  const allSet = Boolean(token && ssdk && uudid);

  const userTrainName = useTrainStore((state) => state.userTrainName);
  const userTrainModel = useTrainStore((state) => state.userTrainModel);
  const routeList = useTrainStore((state) => state.routeList);
  const loadedRouteTrainModel = useTrainStore(
    (state) => state.loadedRouteTrainModel
  );
  const loadedRouteTrainName = useTrainStore(
    (state) => state.loadedRouteTrainName
  );
  const loadedRouteDate = useTrainStore((state) => state.loadedRouteDate);
  const journeyDate = useJourneyStore((state) => state.journeyDate);
  const routeSearchResult = useRouteSearchStore((state) => state.result);

  const hasMatchingRoute = isLoadedRouteMatchingSelection({
    userTrainModel,
    userTrainName,
    journeyDate,
    routeList,
    loadedRouteTrainModel,
    loadedRouteTrainName,
    loadedRouteDate,
  });

  const step1Done = Boolean(userTrainName);
  const step2Done = hasMatchingRoute;
  const step3Done = hasMatchingRoute && routeSearchResult?.status === "found";

  const steps = [
    { num: 1, label: "Train", done: step1Done, active: !step1Done },
    { num: 2, label: "Route", done: step2Done, active: step1Done && !step2Done },
    { num: 3, label: "Tickets", done: step3Done, active: step2Done && !step3Done },
  ];

  const isUpdateAvailable = useApplicationStore(
    (state) => state.isUpdateAvailable
  );
  const updateMetadata = useApplicationStore((state) => state.updateMetadata);
  const pendingUpdate = useApplicationStore((state) => state.pendingUpdate);
  const releaseUrl = updateMetadata?.release_url;

  const handleOpenUpdate = () => {
    setMobileMenuOpen(false);
    if (isTauriRuntime() && pendingUpdate) {
      navigate("/update");
    } else if (releaseUrl) {
      void openExternalUrl(releaseUrl);
    }
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen, setMobileMenuOpen]);

  const handleOpenCredentials = () => {
    if (window.matchMedia("(min-width: 768px)").matches) {
      toggleSidebar();
    } else {
      toggleMobileMenu();
    }
  };

  return (
    <div className="relative flex flex-1 w-full min-w-0 min-h-0 overflow-x-clip">
      {/* Native left activity / credentials rail (>= md), strictly outside desktop titlebar */}
      <aside
        aria-label="Session credentials sidebar"
        className={clsx(
          "hidden md:flex sticky z-20 shrink-0 border-r border-rail-border bg-rail-chrome flex-col overflow-hidden transition-[width] duration-150 select-none",
          hasDesktopTitlebar
            ? "top-8 h-[calc(100dvh-2rem)] lg:static lg:h-full"
            : "top-0 h-dvh lg:static lg:h-full",
          sidebarOpen ? "w-[284px] xl:w-[300px]" : "w-11"
        )}
      >
        {sidebarOpen ? (
          <>
            <div className="flex items-center justify-between gap-2 px-3 h-10 border-b border-rail-border shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <KeyRound size={13} className="text-nord-frost shrink-0" />
                <span className="text-xs font-semibold tracking-tight text-rail-ink truncate">
                  Session &amp; Cache
                </span>
              </div>
              <button
                type="button"
                aria-label="Collapse sidebar"
                onClick={() => setSidebarOpen(false)}
                className="h-6 w-6 flex items-center justify-center rounded hover:bg-rail-hover text-rail-subtle hover:text-rail-ink shrink-0 transition-colors cursor-pointer"
              >
                <X size={13} />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3 select-text">
              <AuthorizationComponent embedded />
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center">
            <div className="w-full h-10 border-b border-rail-border flex items-center justify-center">
              <button
                type="button"
                aria-label="Open session credentials"
                title={
                  allSet
                    ? "Session Credentials (Ready)"
                    : "Session Credentials (Required)"
                }
                onClick={() => setSidebarOpen(true)}
                className="relative h-7 w-7 flex items-center justify-center rounded-md bg-rail-surface border border-rail-border hover:border-rail-border-strong hover:bg-rail-hover text-nord-frost transition-colors cursor-pointer"
              >
                <KeyRound size={14} />
                <span
                  className={clsx(
                    "absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-rail-chrome",
                    allSet ? "bg-nord-green" : "bg-nord-yellow"
                  )}
                />
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile slide-over drawer (< md), strictly outside desktop titlebar */}
      {mobileMenuOpen && (
        <div className="md:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-50 bg-black/70"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu and session credentials"
            className="fixed inset-y-0 left-0 z-50 w-[min(300px,calc(100vw-16px))] max-w-full bg-rail-chrome border-r border-rail-border shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 px-3 h-11 border-b border-rail-border shrink-0 select-none">
              <div className="flex items-center gap-2 min-w-0">
                <KeyRound size={14} className="text-nord-frost shrink-0" />
                <span className="text-xs font-semibold text-rail-ink truncate">
                  Session &amp; Cache
                </span>
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="h-7 w-7 flex items-center justify-center rounded hover:bg-rail-hover text-rail-subtle hover:text-rail-ink shrink-0 transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-4">
              <AuthorizationComponent embedded />

              <div className="border-t border-rail-border pt-3 flex flex-col gap-1 select-none">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-rail-subtle px-1.5">
                  Links
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void openExternalUrl("https://github.com/AhmedTrooper")
                  }
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-rail-muted hover:bg-rail-hover hover:text-rail-ink transition-colors text-left cursor-pointer"
                >
                  <FaGithub size={14} className="shrink-0" />
                  <span>GitHub</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void openExternalUrl("https://www.youtube.com/@AhmedTrooper")
                  }
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-rail-muted hover:bg-rail-hover hover:text-rail-ink transition-colors text-left cursor-pointer"
                >
                  <FaYoutube size={14} className="text-nord-red shrink-0" />
                  <span>Tutorial</span>
                </button>
                {isUpdateAvailable && (pendingUpdate || releaseUrl) && (
                  <button
                    type="button"
                    onClick={handleOpenUpdate}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-semibold text-nord-yellow bg-nord-yellow/12 border border-nord-yellow/30 hover:bg-nord-yellow/20 transition-colors text-left cursor-pointer"
                  >
                    <CiWarning size={15} className="shrink-0" />
                    <span>Update Details</span>
                  </button>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Right main native workspace column */}
      <div className="relative z-10 flex flex-1 flex-col min-w-0 min-h-0">
        {/* Compact native app toolbar (h-10) */}
        <header
          className={clsx(
            "rail-toolbar sticky lg:static z-30 h-10 px-2.5 sm:px-3.5 flex items-center justify-between gap-2 border-b border-rail-border bg-rail-chrome shrink-0 select-none",
            hasDesktopTitlebar ? "top-8" : "top-0"
          )}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={toggleMobileMenu}
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
              className="relative md:hidden h-7 w-7 inline-flex items-center justify-center rounded-md hover:bg-rail-hover text-rail-muted hover:text-rail-ink shrink-0 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
              <span
                className={clsx(
                  "absolute top-1 right-1 h-1.5 w-1.5 rounded-full ring-1 ring-rail-chrome",
                  allSet ? "bg-nord-green" : "bg-nord-yellow"
                )}
              />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Toggle sidebar"
              aria-expanded={sidebarOpen}
              title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
              className="hidden md:inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-rail-hover text-rail-muted hover:text-rail-ink shrink-0 transition-colors cursor-pointer"
            >
              {sidebarOpen ? (
                <PanelLeftClose size={15} />
              ) : (
                <PanelLeftOpen size={15} />
              )}
            </button>

            <div className="flex items-center gap-1.5 min-w-0">
              <TrainFront size={14} className="text-nord-frost shrink-0" />
              <span className="font-semibold text-xs sm:text-[13px] tracking-tight text-rail-ink truncate">
                {hasDesktopTitlebar ? "Ticket Solver" : "Railway Matrix BD"}
              </span>
            </div>

            <span className="rail-tb-steps h-3.5 w-px bg-rail-border mx-0.5 shrink-0" />

            {/* Compact native workflow breadcrumb (shown only when toolbar container has >= 720px) */}
            <ol
              aria-label="Ticket search steps"
              className="rail-tb-steps items-center gap-1 text-[11px] shrink-0"
            >
              {steps.map((step, idx) => (
                <li key={step.num} className="inline-flex items-center gap-1">
                  {idx > 0 && (
                    <ChevronRight
                      size={11}
                      className="text-rail-border-strong shrink-0"
                    />
                  )}
                  <span
                    className={clsx(
                      "inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium whitespace-nowrap transition-colors",
                      step.done
                        ? "text-nord-green bg-nord-green/12"
                        : step.active
                        ? "text-rail-ink bg-nord-ocean/25"
                        : "text-rail-subtle"
                    )}
                  >
                    <span
                      className={clsx(
                        "inline-flex h-3.5 w-3.5 items-center justify-center rounded-full text-[9px] font-bold",
                        step.done
                          ? "bg-nord-green text-rail-chrome"
                          : step.active
                          ? "bg-nord-frost text-rail-chrome"
                          : "bg-rail-raised text-rail-subtle"
                      )}
                    >
                      {step.done ? (
                        <Check size={9} strokeWidth={3} />
                      ) : (
                        step.num
                      )}
                    </span>
                    <span>{step.label}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeSwitcher variant="toolbar" />
            {isUpdateAvailable && (pendingUpdate || releaseUrl) && (
              <button
                type="button"
                onClick={handleOpenUpdate}
                className="inline-flex items-center gap-1 rounded-md border border-nord-yellow/35 bg-nord-yellow/12 px-2 py-1 text-[11px] font-semibold text-nord-yellow shrink-0 hover:bg-nord-yellow/20 transition-colors cursor-pointer"
              >
                <CiWarning size={13} className="shrink-0" />
                <span className="rail-tb-auth-label">Update</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenCredentials}
              aria-label={
                allSet
                  ? "Session credentials ready"
                  : "Open session credentials"
              }
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors shrink-0 cursor-pointer",
                allSet
                  ? "border-rail-border bg-rail-surface text-rail-muted hover:border-rail-border-strong hover:text-rail-ink"
                  : "border-nord-yellow/40 bg-nord-yellow/12 text-nord-yellow hover:bg-nord-yellow/20"
              )}
            >
              <span
                className={clsx(
                  "h-1.5 w-1.5 rounded-full shrink-0",
                  allSet ? "bg-nord-green" : "bg-nord-yellow"
                )}
              />
              <KeyRound size={11} className="shrink-0" />
              <span className="rail-tb-auth-label">
                {allSet ? "Ready" : "Setup Auth"}
              </span>
            </button>
          </div>
        </header>

        {children}
      </div>
    </div>
  );
}
