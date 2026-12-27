import { FaGithub, FaYoutube } from "react-icons/fa";
import { openExternalUrl } from "@/utils/http";
import ApplicationVersion from "./ApplicationVersion";

export default function Footer() {
  return (
    <footer className="w-full border-t border-slate-800/80 bg-rail-chrome/75 backdrop-blur-md mt-4">
      <div className="mx-auto w-full max-w-[1600px] flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-3 text-xs text-rail-muted">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => void openExternalUrl("https://github.com/AhmedTrooper")}
            aria-label="GitHub repository"
            className="inline-flex items-center gap-1.5 text-rail-muted hover:text-rail-ink transition-colors cursor-pointer"
          >
            <FaGithub size={16} />
            <span className="hidden sm:inline">GitHub</span>
          </button>
          <button
            type="button"
            onClick={() =>
              void openExternalUrl("https://www.youtube.com/@AhmedTrooper")
            }
            className="inline-flex items-center gap-1.5 text-rail-muted hover:text-rail-ink transition-colors cursor-pointer"
          >
            <FaYoutube size={16} className="text-rose-400" />
            <span>Tutorial</span>
          </button>
        </div>

        <ApplicationVersion />
      </div>
    </footer>
  );
}
