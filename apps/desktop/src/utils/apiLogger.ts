export interface RailwayApiLogEntry {
  timestamp: string;
  method: string;
  url: string;
  requestBody: unknown;
  status: number | null;
  ok: boolean;
  response: unknown;
  error?: string;
}

declare global {
  interface Window {
    __railwayApiLogs?: RailwayApiLogEntry[];
  }
}

const parseBody = (body: BodyInit | null | undefined): unknown => {
  if (body == null) return null;
  if (typeof body !== "string") return "[non-string body]";
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
};

const MAX_LOG_ENTRIES = 100;

const pushLog = (entry: RailwayApiLogEntry): void => {
  if (typeof window === "undefined") return;
  if (!window.__railwayApiLogs) {
    window.__railwayApiLogs = [];
  }
  window.__railwayApiLogs.push(entry);
  if (window.__railwayApiLogs.length > MAX_LOG_ENTRIES) {
    window.__railwayApiLogs.shift();
  }
};

export const logRailwayApiResponse = async (
  url: string,
  init: RequestInit | undefined,
  response: Response
): Promise<void> => {
  if (!import.meta.env.DEV) return;
  try {
    const method = (init?.method || "GET").toUpperCase();
    const cloned = response.clone();
    const rawText = await cloned.text();

    let parsedResponse: unknown = null;
    if (rawText) {
      try {
        parsedResponse = JSON.parse(rawText);
      } catch {
        parsedResponse = rawText;
      }
    }

    const entry: RailwayApiLogEntry = {
      timestamp: new Date().toISOString(),
      method,
      url,
      requestBody: parseBody(init?.body),
      status: response.status,
      ok: response.ok,
      response: parsedResponse,
    };

    pushLog(entry);

    console.groupCollapsed(`[RailwayAPI] ${method} ${response.status} ${url}`);
    console.log("Entry:", entry);
    console.log("JSON:", JSON.stringify(entry));
    console.groupEnd();
  } catch (err) {
    console.warn("[RailwayAPI Logger Error]", err);
  }
};

export const logRailwayApiError = (
  url: string,
  init: RequestInit | undefined,
  error: unknown
): void => {
  if (!import.meta.env.DEV) return;
  const method = (init?.method || "GET").toUpperCase();
  const entry: RailwayApiLogEntry = {
    timestamp: new Date().toISOString(),
    method,
    url,
    requestBody: parseBody(init?.body),
    status: null,
    ok: false,
    response: null,
    error: error instanceof Error ? error.message : String(error),
  };

  pushLog(entry);
  console.error(`[RailwayAPI Error] ${method} ${url}`, entry);
};
