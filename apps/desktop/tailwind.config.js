const fs = require("fs");
const path = require("path");
const { heroui } = require("@heroui/react");

const themesData = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "./src/data/themes.json"), "utf8")
);

const buildHeroUiThemeColors = (t) => ({
  background: t.rail.canvas,
  foreground: t.rail.ink,
  focus: t.accent.frost,
  divider: t.rail.border,
  content1: t.rail.surface,
  content2: t.rail.raised,
  content3: t.rail.hover,
  content4: t.rail.borderStrong,
  default: {
    50: t.rail.chrome,
    100: t.rail.canvas,
    200: t.rail.raised,
    300: t.herouiDefault["300"],
    400: t.herouiDefault["400"],
    500: t.herouiDefault["500"],
    600: t.herouiDefault["600"],
    700: t.rail.muted,
    800: t.rail.ink,
    900: t.rail.ink,
    DEFAULT: t.rail.raised,
    foreground: t.rail.ink,
  },
  primary: {
    50: t.rail.chrome,
    100: t.rail.canvas,
    200: t.rail.surface,
    300: t.rail.active,
    400: t.accent.ocean,
    500: t.controls.btnTop,
    600: t.accent.ice,
    700: t.accent.frost,
    800: t.rail.muted,
    900: t.rail.ink,
    DEFAULT: t.accent.ocean,
    foreground: t.controls.btnInk,
  },
  secondary: {
    DEFAULT: t.accent.ice,
    foreground: t.rail.chrome,
  },
  success: {
    50: t.rail.popover,
    100: t.rail.raised,
    200: t.rail.borderStrong,
    300: t.accent.green,
    400: t.accent.green,
    500: t.accent.green,
    600: t.accent.green,
    700: t.accent.green,
    800: t.rail.ink,
    900: t.rail.ink,
    DEFAULT: t.accent.green,
    foreground: t.rail.chrome,
  },
  warning: {
    50: t.rail.popover,
    100: t.rail.raised,
    200: t.rail.borderStrong,
    300: t.accent.yellow,
    400: t.accent.yellow,
    500: t.accent.yellow,
    600: t.accent.yellow,
    700: t.accent.yellow,
    800: t.rail.ink,
    900: t.rail.ink,
    DEFAULT: t.accent.yellow,
    foreground: t.rail.chrome,
  },
  danger: {
    50: t.rail.popover,
    100: t.rail.raised,
    200: t.rail.borderStrong,
    300: t.accent.red,
    400: t.accent.red,
    500: t.accent.red,
    600: t.accent.red,
    700: t.accent.red,
    800: t.rail.ink,
    900: t.rail.ink,
    DEFAULT: t.accent.red,
    foreground: t.rail.ink,
  },
});

const defaultTheme = themesData[0];
const heroUiThemes = {
  dark: {
    colors: buildHeroUiThemeColors(defaultTheme),
  },
};

for (const theme of themesData) {
  heroUiThemes[`theme-${theme.id}`] = {
    extend: "dark",
    colors: buildHeroUiThemeColors(theme),
  };
}

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        rail: {
          canvas: "rgb(var(--rail-canvas) / <alpha-value>)",
          chrome: "rgb(var(--rail-chrome) / <alpha-value>)",
          surface: "rgb(var(--rail-surface) / <alpha-value>)",
          popover: "rgb(var(--rail-popover) / <alpha-value>)",
          raised: "rgb(var(--rail-raised) / <alpha-value>)",
          hover: "rgb(var(--rail-hover) / <alpha-value>)",
          active: "rgb(var(--rail-active) / <alpha-value>)",
          border: "rgb(var(--rail-border) / <alpha-value>)",
          "border-strong": "rgb(var(--rail-border-strong) / <alpha-value>)",
          input: "rgb(var(--rail-input) / <alpha-value>)",
          ink: "rgb(var(--rail-ink) / <alpha-value>)",
          muted: "rgb(var(--rail-muted) / <alpha-value>)",
          subtle: "rgb(var(--rail-subtle) / <alpha-value>)",
        },
        nord: {
          teal: "rgb(var(--nord-teal) / <alpha-value>)",
          frost: "rgb(var(--nord-frost) / <alpha-value>)",
          ice: "rgb(var(--nord-ice) / <alpha-value>)",
          ocean: "rgb(var(--nord-ocean) / <alpha-value>)",
          red: "rgb(var(--nord-red) / <alpha-value>)",
          orange: "rgb(var(--nord-orange) / <alpha-value>)",
          yellow: "rgb(var(--nord-yellow) / <alpha-value>)",
          green: "rgb(var(--nord-green) / <alpha-value>)",
          purple: "rgb(var(--nord-purple) / <alpha-value>)",
        },
      },
    },
  },
  darkMode: "class",
  plugins: [
    heroui({
      defaultTheme: "dark",
      defaultExtendTheme: "dark",
      layout: {
        radius: {
          small: "6px",
          medium: "8px",
          large: "10px",
        },
        borderWidth: {
          small: "1px",
          medium: "1px",
          large: "1px",
        },
      },
      themes: heroUiThemes,
    }),
  ],
};
