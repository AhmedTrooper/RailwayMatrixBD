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
          canvas: "#070b14",
          chrome: "#0b1120",
          surface: "#0f172a",
          popover: "#111c33",
          raised: "#131e33",
          hover: "#1b2942",
          active: "#1e3357",
          border: "#1e293b",
          "border-strong": "#334155",
          input: "#28354d",
          ink: "#f8fafc",
          muted: "#cbd5e1",
          subtle: "#94a3b8",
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
          small: "8px",
          medium: "10px",
          large: "14px",
        },
        borderWidth: {
          small: "1px",
          medium: "1px",
          large: "1.5px",
        },
      },
      themes: {
        dark: {
          colors: {
            background: "#070b14",
            foreground: "#f8fafc",
            focus: "#3b82f6",
            divider: "#1e293b",
            content1: "#0f172a",
            content2: "#131e33",
            content3: "#1b2942",
            content4: "#1e3357",
            default: {
              50: "#0b1120",
              100: "#0f172a",
              200: "#131e33",
              300: "#1e293b",
              400: "#334155",
              500: "#475569",
              600: "#64748b",
              700: "#94a3b8",
              800: "#cbd5e1",
              900: "#f8fafc",
              DEFAULT: "#1b2942",
              foreground: "#f8fafc",
            },
            primary: {
              50: "#08142e",
              100: "#0e2252",
              200: "#173782",
              300: "#1e4db5",
              400: "#2563eb",
              500: "#3b82f6",
              600: "#60a5fa",
              700: "#93c5fd",
              800: "#bfdbfe",
              900: "#dbeafe",
              DEFAULT: "#2563eb",
              foreground: "#ffffff",
            },
            secondary: {
              DEFAULT: "#0284c7",
              foreground: "#ffffff",
            },
            success: {
              DEFAULT: "#10b981",
              foreground: "#031a11",
            },
            warning: {
              DEFAULT: "#f59e0b",
              foreground: "#1c1202",
            },
            danger: {
              DEFAULT: "#f43f5e",
              foreground: "#ffffff",
            },
          },
        },
      },
    }),
  ],
};
