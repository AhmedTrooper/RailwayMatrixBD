import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Check, ChevronDown, Palette } from "lucide-react";
import {
  APP_THEMES,
  getThemeById,
  useThemeStore,
} from "@/store/themeStore";

interface ThemeSwitcherProps {
  variant?: "toolbar" | "list";
}

export default function ThemeSwitcher({
  variant = "toolbar",
}: ThemeSwitcherProps) {
  const themeId = useThemeStore((state) => state.themeId);
  const setTheme = useThemeStore((state) => state.setTheme);
  const activeTheme = getThemeById(themeId);

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || variant !== "toolbar") return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, variant]);

  if (variant === "list") {
    return (
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-rail-subtle">
          <span className="inline-flex items-center gap-1.5">
            <Palette size={11} className="text-nord-frost" />
            Theme
          </span>
          <span className="text-rail-muted font-medium normal-case truncate">
            {activeTheme.name}
          </span>
        </div>

        <div
          role="radiogroup"
          aria-label="Color theme"
          className="grid grid-cols-2 gap-1.5"
        >
          {APP_THEMES.map((theme) => {
            const isSelected = theme.id === themeId;
            return (
              <button
                key={theme.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setTheme(theme.id)}
                className={clsx(
                  "flex flex-col gap-1 rounded-md border px-2 py-1.5 text-left transition-colors cursor-pointer min-w-0",
                  isSelected
                    ? "border-nord-frost/70 bg-rail-active text-rail-ink"
                    : "border-rail-border bg-rail-surface text-rail-muted hover:bg-rail-hover hover:text-rail-ink"
                )}
              >
                <div className="flex items-center justify-between gap-1 min-w-0">
                  <span className="text-[11px] font-semibold truncate">
                    {theme.name}
                  </span>
                  {isSelected && (
                    <Check size={11} className="text-nord-frost shrink-0" />
                  )}
                </div>
                <div className="flex items-center gap-1" aria-hidden="true">
                  {theme.swatches.map((hex, i) => (
                    <span
                      key={i}
                      className="h-2 w-2 rounded-full border border-white/15 shrink-0"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-label={`Switch theme (current: ${activeTheme.name})`}
        aria-haspopup="menu"
        aria-expanded={open}
        title={`Theme: ${activeTheme.name}`}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 rounded-md border border-rail-border bg-rail-surface px-2 py-1 text-[11px] font-medium text-rail-muted hover:border-rail-border-strong hover:text-rail-ink transition-colors shrink-0 cursor-pointer"
      >
        <span
          className="inline-flex items-center -space-x-1 shrink-0"
          aria-hidden="true"
        >
          <span
            className="h-2.5 w-2.5 rounded-full border border-rail-border-strong"
            style={{ backgroundColor: activeTheme.swatches[0] }}
          />
          <span
            className="h-2.5 w-2.5 rounded-full border border-rail-chrome"
            style={{ backgroundColor: activeTheme.swatches[1] }}
          />
        </span>
        <span className="rail-tb-theme-label max-w-[118px] truncate">
          {activeTheme.name}
        </span>
        <ChevronDown
          size={11}
          className={clsx(
            "text-rail-subtle transition-transform shrink-0",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Select application theme"
          className="absolute right-0 top-full mt-1.5 z-50 w-56 max-w-[calc(100vw-16px)] rounded-lg border border-rail-border-strong bg-rail-popover shadow-2xl p-1"
        >
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-rail-subtle border-b border-rail-border mb-1 flex items-center justify-between">
            <span>Appearance</span>
            <span>{APP_THEMES.length} themes</span>
          </div>

          <div className="grid gap-0.5">
            {APP_THEMES.map((theme) => {
              const isSelected = theme.id === themeId;
              return (
                <button
                  key={theme.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => {
                    setTheme(theme.id);
                    setOpen(false);
                  }}
                  className={clsx(
                    "w-full flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left transition-colors cursor-pointer",
                    isSelected
                      ? "bg-rail-active text-rail-ink"
                      : "text-rail-muted hover:bg-rail-hover hover:text-rail-ink"
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="grid grid-cols-2 gap-0.5 p-0.5 rounded bg-rail-chrome border border-rail-border shrink-0"
                      aria-hidden="true"
                    >
                      {theme.swatches.map((hex, i) => (
                        <span
                          key={i}
                          className="h-2 w-2 rounded-[2px]"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium leading-tight truncate text-rail-ink">
                        {theme.name}
                      </p>
                      <p className="text-[10px] leading-tight truncate text-rail-subtle">
                        {theme.subtitle}
                      </p>
                    </div>
                  </div>
                  {isSelected && (
                    <Check size={13} className="text-nord-frost shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
