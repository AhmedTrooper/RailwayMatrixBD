import { ReactNode, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import {
  KeyRound,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  TrainFront,
  X,
} from "lucide-react";
import { FaGithub, FaYoutube } from "react-icons/fa";
import { CiWarning } from "react-icons/ci";
import AmbientMeshBackground from "@/components/global/AmbientMeshBackground";
import AuthorizationComponent from "@/components/home/AuthorizationComponent";
import { useAuthorizationStore } from "@/store/AuthorizationStore";
import { useLayoutStore } from "@/store/layoutStore";
import { useApplicationStore } from "@/store/ApplicationStore";
import { isTauriRuntime, openExternalUrl } from "@/utils/http";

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
    <div className="relative flex flex-1 w-full min-w-0 overflow-x-clip">
      <AmbientMeshBackground />

      {/* Collapsible left sidebar (>= md), strictly outside desktop titlebar */}
      <aside
        aria-label="Session credentials sidebar"
        className={clsx(
          "hidden md:flex sticky z-20 shrink-0 border-r border-slate-800/80 bg-rail-chrome/88 backdrop-blur-xl flex-col overflow-hidden transition-[width] duration-200",
          hasDesktopTitlebar
            ? "top-9 h-[calc(100dvh-2.25rem)]"
            : "top-0 h-dvh",
          sidebarOpen ? "w-[310px] lg:w-[336px]" : "w-14"
        )}
      >
        {sidebarOpen ? (
          <>
            <div className="flex items-center justify-between gap-2 px-3.5 h-[52px] border-b border-slate-800/80 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500/25 to-cyan-500/20 border border-blue-400/30 flex items-center justify-center text-sky-300 shrink-0">
                  <KeyRound size={14} />
                </span>
                <span className="text-sm font-semibold text-rail-ink truncate">
                  Session Credentials
                </span>
              </div>
              <button
                type="button"
                aria-label="Collapse sidebar"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 rounded-md hover:bg-rail-hover text-rail-subtle hover:text-rail-ink shrink-0 transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3.5">
              <AuthorizationComponent embedded />
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center py-3">
            <button
              type="button"
              aria-label="Open session credentials"
              title={
                allSet
                  ? "Session Credentials (Ready)"
                  : "Session Credentials (Required)"
              }
              onClick={() => setSidebarOpen(true)}
              className="relative p-2.5 rounded-lg bg-rail-raised/70 border border-slate-700/60 hover:border-blue-400/50 hover:bg-rail-hover text-sky-300 transition-colors cursor-pointer"
            >
              <KeyRound size={17} />
              <span
                className={clsx(
                  "absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-rail-chrome",
                  allSet ? "bg-emerald-400" : "bg-amber-400"
                )}
              />
            </button>
          </div>
        )}
      </aside>

      {/* Mobile slide-over drawer (< md), strictly outside desktop titlebar */}
      {mobileMenuOpen && (
        <div className="md:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu and session credentials"
            className="fixed inset-y-0 left-0 z-50 w-[min(320px,calc(100vw-16px))] max-w-full bg-rail-chrome/95 backdrop-blur-xl border-r border-slate-700/60 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 px-3 py-3 border-b border-slate-800/80 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500/25 to-cyan-500/20 border border-blue-400/30 flex items-center justify-center text-sky-300 shrink-0">
                  <KeyRound size={14} />
                </span>
                <span className="text-sm font-semibold text-rail-ink truncate">
                  Credentials
                </span>
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-md hover:bg-rail-hover text-rail-subtle hover:text-rail-ink shrink-0 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 flex flex-col gap-4">
              <AuthorizationComponent embedded />

              <div className="border-t border-slate-800/80 pt-3 flex flex-col gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-rail-subtle px-1">
                  Links
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void openExternalUrl("https://github.com/AhmedTrooper")
                  }
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-rail-muted hover:bg-rail-hover hover:text-rail-ink transition-colors text-left cursor-pointer"
                >
                  <FaGithub size={15} className="shrink-0" />
                  <span>GitHub</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void openExternalUrl("https://www.youtube.com/@AhmedTrooper")
                  }
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-rail-muted hover:bg-rail-hover hover:text-rail-ink transition-colors text-left cursor-pointer"
                >
                  <FaYoutube size={15} className="text-rose-400 shrink-0" />
                  <span>Tutorial</span>
                </button>
                {isUpdateAvailable && (pendingUpdate || releaseUrl) && (
                  <button
                    type="button"
                    onClick={handleOpenUpdate}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-amber-300 bg-amber-500/15 border border-amber-400/30 hover:bg-amber-500/20 transition-colors text-left cursor-pointer"
                  >
                    <CiWarning size={16} className="shrink-0" />
                    <span>Update Details</span>
                  </button>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Right main workspace column with single unified in-app header */}
      <div className="relative z-10 flex flex-1 flex-col min-w-0">
        <header
          className={clsx(
            "sticky z-30 h-[52px] px-2.5 sm:px-4 flex items-center justify-between gap-2 border-b border-slate-800/80 bg-rail-chrome/75 backdrop-blur-xl",
            hasDesktopTitlebar ? "top-9" : "top-0"
          )}
        >
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={toggleMobileMenu}
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
              className="relative md:hidden inline-flex items-center justify-center p-1.5 rounded-lg hover:bg-rail-hover text-rail-muted hover:text-rail-ink shrink-0 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              <span
                className={clsx(
                  "absolute top-1 right-1 h-1.5 w-1.5 rounded-full ring-1 ring-rail-chrome",
                  allSet ? "bg-emerald-400" : "bg-amber-400"
                )}
              />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Toggle sidebar"
              aria-expanded={sidebarOpen}
              className="hidden md:inline-flex items-center justify-center p-1.5 rounded-lg hover:bg-rail-hover text-rail-muted hover:text-rail-ink shrink-0 transition-colors cursor-pointer"
            >
              {sidebarOpen ? (
                <PanelLeftClose size={17} />
              ) : (
                <PanelLeftOpen size={17} />
              )}
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-blue-500/25 to-cyan-500/20 border border-blue-400/30 flex items-center justify-center text-sky-300 shrink-0 shadow-[0_0_20px_-8px_rgba(56,189,248,0.65)]">
                <TrainFront size={15} />
              </span>
              <span className="font-bold text-sm sm:text-base tracking-tight truncate rail-heading-gradient">
                Railway Matrix BD
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isUpdateAvailable && (pendingUpdate || releaseUrl) && (
              <button
                type="button"
                onClick={handleOpenUpdate}
                className="flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300 shrink-0 hover:bg-amber-500/25 transition-colors cursor-pointer"
              >
                <CiWarning size={13} className="shrink-0" />
                <span className="hidden sm:inline">Update</span>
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
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors shrink-0 cursor-pointer",
                allSet
                  ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                  : "border-amber-400/30 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
              )}
            >
              <span
                className={clsx(
                  "h-1.5 w-1.5 rounded-full shrink-0",
                  allSet ? "bg-emerald-400" : "bg-amber-400"
                )}
              />
              <KeyRound size={12} className="shrink-0" />
              <span className="hidden min-[310px]:inline">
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
