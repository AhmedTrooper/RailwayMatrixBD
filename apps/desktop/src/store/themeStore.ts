import { create } from "zustand";
import themesData from "@/data/themes.json";

export interface AppThemeDefinition {
  id: string;
  name: string;
  subtitle: string;
  swatches: [string, string, string, string];
  rail: {
    canvas: string;
    chrome: string;
    surface: string;
    popover: string;
    raised: string;
    hover: string;
    active: string;
    border: string;
    borderStrong: string;
    input: string;
    ink: string;
    muted: string;
    subtle: string;
  };
  accent: {
    teal: string;
    frost: string;
    ice: string;
    ocean: string;
    red: string;
    orange: string;
    yellow: string;
    green: string;
    purple: string;
  };
  controls: {
    cardHoverBg: string;
    btnTop: string;
    btnBottom: string;
    btnInk: string;
    btnBorder: string;
    secHoverBorder: string;
    scrollThumb: string;
    scrollThumbHover: string;
    graphPill0: string;
    graphPill1: string;
    graphPill2: string;
    graphPill3: string;
  };
  herouiDefault: {
    "300": string;
    "400": string;
    "500": string;
    "600": string;
  };
}

export const APP_THEMES = themesData as AppThemeDefinition[];
export type ThemeId = (typeof APP_THEMES)[number]["id"];

export const DEFAULT_THEME_ID: ThemeId = "catppuccin";
export const THEME_STORAGE_KEY = "railwaymatrix_theme";

const THEME_CLASS_PREFIX = "theme-";

const hexToRgbTriplet = (hex: string): string => {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
};

export const getThemeById = (id: string | null | undefined): AppThemeDefinition =>
  APP_THEMES.find((theme) => theme.id === id) ?? APP_THEMES[0];

export const readStoredThemeId = (): ThemeId => {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return DEFAULT_THEME_ID;
    }
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return getThemeById(stored).id;
  } catch {
    return DEFAULT_THEME_ID;
  }
};

export const applyThemeToDocument = (themeId: ThemeId): AppThemeDefinition => {
  const theme = getThemeById(themeId);
  if (typeof document === "undefined") return theme;

  const root = document.documentElement;
  root.dataset.theme = theme.id;

  // Keep `dark` plus the active HeroUI `theme-<id>` class so HeroUI CSS variables switch cleanly
  const toRemove: string[] = [];
  root.classList.forEach((cls) => {
    if (cls.startsWith(THEME_CLASS_PREFIX)) {
      toRemove.push(cls);
    }
  });
  for (const cls of toRemove) {
    root.classList.remove(cls);
  }
  root.classList.add("dark", `${THEME_CLASS_PREFIX}${theme.id}`);

  // Rail surface & text RGB triplets (consumed by Tailwind `rgb(var(--...) / <alpha-value>)` & SVG)
  const setRgb = (name: string, hex: string) => {
    root.style.setProperty(name, hexToRgbTriplet(hex));
  };

  setRgb("--rail-canvas", theme.rail.canvas);
  setRgb("--rail-chrome", theme.rail.chrome);
  setRgb("--rail-surface", theme.rail.surface);
  setRgb("--rail-popover", theme.rail.popover);
  setRgb("--rail-raised", theme.rail.raised);
  setRgb("--rail-hover", theme.rail.hover);
  setRgb("--rail-active", theme.rail.active);
  setRgb("--rail-border", theme.rail.border);
  setRgb("--rail-border-strong", theme.rail.borderStrong);
  setRgb("--rail-input", theme.rail.input);
  setRgb("--rail-ink", theme.rail.ink);
  setRgb("--rail-muted", theme.rail.muted);
  setRgb("--rail-subtle", theme.rail.subtle);

  // Semantic accent RGB triplets
  setRgb("--nord-teal", theme.accent.teal);
  setRgb("--nord-frost", theme.accent.frost);
  setRgb("--nord-ice", theme.accent.ice);
  setRgb("--nord-ocean", theme.accent.ocean);
  setRgb("--nord-red", theme.accent.red);
  setRgb("--nord-orange", theme.accent.orange);
  setRgb("--nord-yellow", theme.accent.yellow);
  setRgb("--nord-green", theme.accent.green);
  setRgb("--nord-purple", theme.accent.purple);

  // Controls, gradients, scrollbars, and SVG pill fills
  root.style.setProperty("--rail-card-hover-bg", theme.controls.cardHoverBg);
  root.style.setProperty("--rail-btn-top", theme.controls.btnTop);
  root.style.setProperty("--rail-btn-bottom", theme.controls.btnBottom);
  root.style.setProperty("--rail-btn-ink", theme.controls.btnInk);
  setRgb("--rail-btn-border", theme.controls.btnBorder);
  root.style.setProperty("--rail-sec-hover-border", theme.controls.secHoverBorder);
  root.style.setProperty("--rail-scroll-thumb", theme.controls.scrollThumb);
  root.style.setProperty(
    "--rail-scroll-thumb-hover",
    theme.controls.scrollThumbHover
  );
  root.style.setProperty("--graph-pill-0", theme.controls.graphPill0);
  root.style.setProperty("--graph-pill-1", theme.controls.graphPill1);
  root.style.setProperty("--graph-pill-2", theme.controls.graphPill2);
  root.style.setProperty("--graph-pill-3", theme.controls.graphPill3);

  try {
    window.localStorage?.setItem(THEME_STORAGE_KEY, theme.id);
  } catch {
    // Ignore storage unavailability in restricted contexts.
  }

  return theme;
};

interface ThemeState {
  themeId: ThemeId;
  setTheme: (themeId: ThemeId) => void;
}

const initialThemeId = readStoredThemeId();

export const useThemeStore = create<ThemeState>((set) => ({
  themeId: initialThemeId,
  setTheme: (themeId) => {
    const applied = applyThemeToDocument(themeId);
    set({ themeId: applied.id });
  },
}));
