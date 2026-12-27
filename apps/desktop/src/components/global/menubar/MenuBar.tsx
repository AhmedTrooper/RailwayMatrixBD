import { ArrowLeft, ArrowRight, Maximize2, Minus, X } from "lucide-react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function MenuBar() {
  const [isFullScreen, setIsFullScreen] = useState(false);
  const navigate = useNavigate();

  const startDraggingWindow = async () => {
    try {
      await getCurrentWindow().startDragging();
    } catch {
      // Browser has no native window drag.
    }
  };

  const hideWindow = async () => {
    try {
      await getCurrentWindow().minimize();
    } catch {
      // Browser has no native minimize.
    }
  };

  const handleFullScreen = async () => {
    try {
      const current = await getCurrentWindow().isFullscreen();
      const next = !current;
      await getCurrentWindow().setFullscreen(next);
      setIsFullScreen(next);
    } catch {
      setIsFullScreen((prev) => !prev);
    }
  };

  const handleWindowClose = async () => {
    try {
      await getCurrentWindow().close();
    } catch {
      // Browser has no native close.
    }
  };

  return (
    <header className="menu-bar fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-2 h-8 px-2.5 bg-rail-chrome border-b border-rail-border select-none">
      {/* Authentic macOS-style traffic light window controls */}
      <div className="group flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={handleWindowClose}
          aria-label="Close window"
          title="Close"
          className="h-3 w-3 rounded-full bg-[#ff5f57] border border-black/25 flex items-center justify-center text-black/0 group-hover:text-black/75 transition-colors cursor-pointer"
        >
          <X size={8} strokeWidth={3} />
        </button>
        <button
          type="button"
          onClick={hideWindow}
          aria-label="Minimize window"
          title="Minimize"
          className="h-3 w-3 rounded-full bg-[#febc2e] border border-black/25 flex items-center justify-center text-black/0 group-hover:text-black/75 transition-colors cursor-pointer"
        >
          <Minus size={8} strokeWidth={3} />
        </button>
        <button
          type="button"
          onClick={handleFullScreen}
          aria-label={isFullScreen ? "Exit fullscreen" : "Enter fullscreen"}
          title={isFullScreen ? "Exit fullscreen" : "Fullscreen"}
          className="h-3 w-3 rounded-full bg-[#28c840] border border-black/25 flex items-center justify-center text-black/0 group-hover:text-black/75 transition-colors cursor-pointer"
        >
          <Maximize2 size={7} strokeWidth={3} />
        </button>
      </div>

      <div
        data-tauri-drag-region
        onMouseDown={startDraggingWindow}
        className="flex-1 min-w-0 h-full cursor-grab active:cursor-grabbing select-none flex items-center justify-center px-2"
      >
        <span className="text-[11px] font-medium tracking-wide text-rail-subtle truncate pointer-events-none">
          Railway Matrix BD
        </span>
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          title="Back"
          className="h-6 w-6 flex items-center justify-center rounded hover:bg-rail-hover text-rail-subtle hover:text-rail-ink transition-colors cursor-pointer"
        >
          <ArrowLeft size={12} />
        </button>
        <button
          type="button"
          onClick={() => navigate(1)}
          aria-label="Go forward"
          title="Forward"
          className="h-6 w-6 flex items-center justify-center rounded hover:bg-rail-hover text-rail-subtle hover:text-rail-ink transition-colors cursor-pointer"
        >
          <ArrowRight size={12} />
        </button>
      </div>
    </header>
  );
}
