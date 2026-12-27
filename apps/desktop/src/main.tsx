import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import App from "./App";
import Home from "./routes/Home";
import UpdatePage from "./routes/Update";
import { HeroUIProvider, ToastProvider } from "@heroui/react";
import "@fontsource-variable/inter";
import { applyThemeToDocument, useThemeStore } from "./store/themeStore";

applyThemeToDocument(useThemeStore.getState().themeId);

const dismissBootSplash = () => {
  const splash = document.getElementById("boot-splash");
  if (!splash) return;

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReducedMotion) {
    splash.remove();
    return;
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      splash.classList.add("is-hidden");
      window.setTimeout(() => splash.remove(), 240);
    });
  });
};

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <HeroUIProvider>
      <ToastProvider />
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={<App />}
          >
            <Route
              index
              element={<Home />}
            />
            <Route
              path="update"
              element={<UpdatePage />}
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </HeroUIProvider>
  </React.StrictMode>
);

dismissBootSplash();
