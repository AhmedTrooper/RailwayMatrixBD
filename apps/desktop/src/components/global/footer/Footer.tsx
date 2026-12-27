import clsx from "clsx";
import { FaGithub, FaYoutube } from "react-icons/fa";
import { useAuthorizationStore } from "@/store/AuthorizationStore";
import { useLayoutStore } from "@/store/layoutStore";
import { openExternalUrl } from "@/utils/http";
import { isoToRailwayDate, maxBookableIsoDate } from "@/utils/journeyDates";
import ApplicationVersion from "./ApplicationVersion";

export default function Footer() {
  const token = useAuthorizationStore((state) => state.token);
  const ssdk = useAuthorizationStore((state) => state.ssdk);
  const uudid = useAuthorizationStore((state) => state.uudid);
  const allSet = Boolean(token && ssdk && uudid);

  const setSidebarOpen = useLayoutStore((state) => state.setSidebarOpen);
  const setMobileMenuOpen = useLayoutStore((state) => state.setMobileMenuOpen);

  const openThroughDate = isoToRailwayDate(maxBookableIsoDate());

  const handleOpenCredentials = () => {
    if (window.matchMedia("(min-width: 768px)").matches) {
      setSidebarOpen(true);
    } else {
      setMobileMenuOpen(true);
    }
  };

  return (
    <footer className="w-full h-7 shrink-0 border-t border-rail-border bg-rail-chrome px-2.5 sm:px-3.5 flex items-center justify-between gap-2 text-[11px] text-rail-subtle select-none overflow-hidden">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={handleOpenCredentials}
          className="inline-flex items-center gap-1.5 text-rail-muted hover:text-rail-ink transition-colors whitespace-nowrap cursor-pointer"
        >
          <span
            className={clsx(
              "h-1.5 w-1.5 rounded-full shrink-0",
              allSet ? "bg-nord-green" : "bg-nord-yellow"
            )}
          />
          <span>{allSet ? "Session Ready" : "Auth Required"}</span>
        </button>

        <span className="hidden md:inline-block h-3 w-px bg-rail-border shrink-0" />

        <span className="hidden md:inline truncate tabular-nums">
          Window open through{" "}
          <span className="text-rail-muted font-medium">{openThroughDate}</span>
        </span>

        <span className="hidden xl:inline-block h-3 w-px bg-rail-border shrink-0" />

        <span className="hidden xl:inline whitespace-nowrap">
          10m SQLite cache
        </span>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => void openExternalUrl("https://github.com/AhmedTrooper")}
          aria-label="GitHub repository"
          className="inline-flex items-center gap-1 text-rail-subtle hover:text-rail-ink transition-colors cursor-pointer"
        >
          <FaGithub size={12} />
          <span className="hidden sm:inline">GitHub</span>
        </button>
        <button
          type="button"
          onClick={() =>
            void openExternalUrl("https://www.youtube.com/@AhmedTrooper")
          }
          className="inline-flex items-center gap-1 text-rail-subtle hover:text-rail-ink transition-colors cursor-pointer"
        >
          <FaYoutube size={12} className="text-nord-red" />
          <span className="hidden sm:inline">Tutorial</span>
        </button>
        <span className="h-3 w-px bg-rail-border shrink-0" />
        <ApplicationVersion />
      </div>
    </footer>
  );
}
