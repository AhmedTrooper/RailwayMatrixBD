const { heroui } = require("@heroui/react");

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
          canvas: "#2e3440",
          chrome: "#272c36",
          surface: "#343b49",
          popover: "#323947",
          raised: "#3b4252",
          hover: "#434c5e",
          active: "#3f5268",
          border: "#434c5e",
          "border-strong": "#4c566a",
          input: "#4b566b",
          ink: "#eceff4",
          muted: "#d8dee9",
          subtle: "#97a5bc",
        },
        nord: {
          teal: "#8fbcbb",
          frost: "#88c0d0",
          ice: "#81a1c1",
          ocean: "#5e81ac",
          red: "#bf616a",
          orange: "#d08770",
          yellow: "#ebcb8b",
          green: "#a3be8c",
          purple: "#b48ead",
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
      themes: {
        dark: {
          colors: {
            background: "#2e3440",
            foreground: "#eceff4",
            focus: "#88c0d0",
            divider: "#434c5e",
            content1: "#343b49",
            content2: "#3b4252",
            content3: "#434c5e",
            content4: "#4c566a",
            default: {
              50: "#272c36",
              100: "#2e3440",
              200: "#3b4252",
              300: "#637089",
              400: "#8f9eb8",
              500: "#aebbd1",
              600: "#c6d0e0",
              700: "#d8dee9",
              800: "#e5e9f0",
              900: "#eceff4",
              DEFAULT: "#3b4252",
              foreground: "#eceff4",
            },
            primary: {
              50: "#243042",
              100: "#2d3e56",
              200: "#3a506e",
              300: "#4a668a",
              400: "#5e81ac",
              500: "#7094be",
              600: "#81a1c1",
              700: "#88c0d0",
              800: "#b5d8e3",
              900: "#dceef4",
              DEFAULT: "#5e81ac",
              foreground: "#eceff4",
            },
            secondary: {
              DEFAULT: "#81a1c1",
              foreground: "#2e3440",
            },
            success: {
              DEFAULT: "#a3be8c",
              foreground: "#232a1e",
            },
            warning: {
              DEFAULT: "#ebcb8b",
              foreground: "#2e2615",
            },
            danger: {
              DEFAULT: "#bf616a",
              foreground: "#eceff4",
            },
          },
        },
      },
    }),
  ],
};
