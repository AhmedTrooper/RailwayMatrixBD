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
    <header className="menu-bar fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-2 h-9 px-2 bg-rail-chrome/95 backdrop-blur-xl border-b border-slate-800/80">
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={handleWindowClose}
          aria-label="Close window"
          className="p-1.5 rounded-md hover:bg-rose-500/20 text-rail-subtle hover:text-rose-300 transition-colors cursor-pointer"
        >
          <X size={13} />
        </button>
        <button
          type="button"
          onClick={hideWindow}
          aria-label="Minimize window"
          className="p-1.5 rounded-md hover:bg-rail-hover text-rail-subtle hover:text-rail-ink transition-colors cursor-pointer"
        >
          <Minus size={13} />
        </button>
        <button
          type="button"
          onClick={handleFullScreen}
          aria-label={isFullScreen ? "Exit fullscreen" : "Enter fullscreen"}
          className="p-1.5 rounded-md hover:bg-rail-hover text-rail-subtle hover:text-rail-ink transition-colors cursor-pointer"
        >
          <Maximize2 size={12} />
        </button>
      </div>

      <div
        data-tauri-drag-region
        onMouseDown={startDraggingWindow}
        className="flex-1 min-w-0 h-full cursor-grab active:cursor-grabbing select-none flex items-center justify-center"
      >
        <span className="h-1 w-10 rounded-full bg-slate-700/70" />
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="p-1.5 rounded-md hover:bg-rail-hover text-rail-subtle hover:text-rail-ink transition-colors cursor-pointer"
        >
          <ArrowLeft size={13} />
        </button>
        <button
          type="button"
          onClick={() => navigate(1)}
          aria-label="Go forward"
          className="p-1.5 rounded-md hover:bg-rail-hover text-rail-subtle hover:text-rail-ink transition-colors cursor-pointer"
        >
          <ArrowRight size={13} />
        </button>
      </div>
    </header>
  );
}
