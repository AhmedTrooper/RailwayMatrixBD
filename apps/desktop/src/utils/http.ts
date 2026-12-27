import { logRailwayApiError, logRailwayApiResponse } from "./apiLogger";

const RAIL_API = "https://railspaapi.shohoz.com";

export const stripQuotesAndTrim = (value: string): string => {
  let cleaned = value.trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
};

export const normalizeAuthToken = (token: string): string => {
  let value = stripQuotesAndTrim(token);
  if (value.toLowerCase().startsWith("bearer ")) {
    value = value.slice(7).trim();
  }
  return value;
};

export const railwayAuthHeaders = (auth: {
  token: string | null;
  ssdk: string | null;
  uudid: string | null;
}): HeadersInit => ({
  Accept: "application/json",
  Authorization: `Bearer ${normalizeAuthToken(auth.token || "")}`,
  "x-device-id": stripQuotesAndTrim(auth.uudid || ""),
  "x-device-key": stripQuotesAndTrim(auth.ssdk || ""),
});

export const isTauriRuntime = (): boolean =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export const openExternalUrl = async (url: string): Promise<void> => {
  if (isTauriRuntime()) {
    try {
      const { openUrl } = await import("@tauri-apps/plugin-opener");
      await openUrl(url);
      return;
    } catch {
      // Fallback to window.open below.
    }
  }
  window.open(url, "_blank", "noopener,noreferrer");
};

const toBrowserUrl = (url: string): string => {
  if (url.startsWith(RAIL_API)) return `/railway-api${url.slice(RAIL_API.length)}`;
  return url;
};

const isAbortError = (error: unknown, init?: RequestInit): boolean => {
  if (init?.signal?.aborted) return true;
  if (error instanceof DOMException && error.name === "AbortError") return true;
  if (error instanceof Error && error.name === "AbortError") return true;
  return false;
};

export const appFetch = async (
  url: string,
  init?: RequestInit
): Promise<Response> => {
  const isRailwayApi = url.startsWith(RAIL_API);

  const doFetch = async (): Promise<Response> => {
    if (isTauriRuntime()) {
      const { fetch } = await import("@tauri-apps/plugin-http");
      return fetch(url, init);
    }

    return window.fetch(toBrowserUrl(url), init);
  };

  if (!isRailwayApi || !import.meta.env.DEV) {
    return doFetch();
  }

  try {
    const response = await doFetch();
    await logRailwayApiResponse(url, init, response);
    return response;
  } catch (error) {
    if (!isAbortError(error, init)) {
      logRailwayApiError(url, init, error);
    }
    throw error;
  }
};
