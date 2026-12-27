const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// "12:49 am BST" -> minutes since midnight, null if unreadable
const toMinutes = (s: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})\s*([ap])m/i.exec(s ?? "");
  return m
    ? ((+m[1] % 12) + (m[3].toLowerCase() === "p" ? 12 : 0)) * 60 + +m[2]
    : null;
};

/**
 * Days after stop 0's departure date on which the train reaches/leaves each stop.
 * Tolerant of individual missing/unreadable times so one bad stop doesn't wipe out
 * overnight offsets for the rest of the train.
 */
export const computeDayOffsets = (
  stops: { arrival_time: string | null; departure_time: string | null }[]
): number[] => {
  let day = 0;
  let prev = -1;
  const offsets: number[] = [];

  for (const [i, s] of stops.entries()) {
    const times = [
      i > 0 ? s.arrival_time : null,
      i < stops.length - 1 ? s.departure_time : null,
    ];
    for (const t of times) {
      if (t == null) continue;
      const min = toMinutes(t);
      if (min === null) continue;
      // Only treat a genuine wrap (>3h backwards jump, e.g. evening -> after midnight)
      // as a midnight crossing so a 1–5 minute timetable typo never shifts dates by +1 day.
      if (prev !== -1 && prev - min > 180) {
        day++;
      }
      if (prev === -1 || min >= prev || prev - min > 180) {
        prev = min;
      }
    }
    offsets.push(day);
  }

  return offsets;
};

/** Shift "YYYY-MM-DD" by `days` -> "YYYY-MM-DD" (UTC calendar math). */
export const shiftIsoDate = (iso: string, days: number): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/** "YYYY-MM-DD" -> "DD-Mon-YYYY" for Railway API and booking URLs. */
export const isoToRailwayDate = (iso: string): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${String(d.getUTCDate()).padStart(2, "0")}-${MONTHS[d.getUTCMonth()]}-${d.getUTCFullYear()}`;
};

/** Picked "YYYY-MM-DD" + days -> "DD-Mon-YYYY". */
export const shiftedDate = (iso: string, days: number): string =>
  isoToRailwayDate(shiftIsoDate(iso, days));

/** Day offset of `stopIndex` relative to the user's chosen `startIndex`. */
export const relativeStopDayOffset = (
  offsets: number[] | null,
  stopIndex: number,
  startIndex: number
): number => (offsets?.[stopIndex] ?? 0) - (offsets?.[startIndex] ?? 0);

/** "YYYY-MM-DD" boarding date for `stopIndex` when user picked `pickedIso` at `startIndex`. */
export const stopBoardingIsoDate = (
  pickedIso: string,
  offsets: number[] | null,
  stopIndex: number,
  startIndex: number
): string => shiftIsoDate(pickedIso, relativeStopDayOffset(offsets, stopIndex, startIndex));

/** "DD-Mon-YYYY" boarding date for `stopIndex` relative to `startIndex`. */
export const stopBoardingRailwayDate = (
  pickedIso: string | null,
  formattedFallback: string | null,
  offsets: number[] | null,
  stopIndex: number,
  startIndex: number
): string => {
  if (!pickedIso) return formattedFallback || "";
  return isoToRailwayDate(stopBoardingIsoDate(pickedIso, offsets, stopIndex, startIndex));
};

/** Expected `parent_route.departure_date` ("YYYY-MM-DD") for the train run at `startIndex` on `pickedIso`. */
export const expectedParentDepartureDate = (
  pickedIso: string,
  offsets: number[] | null,
  startIndex: number
): string => shiftIsoDate(pickedIso, -(offsets?.[startIndex] ?? 0));

const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/** Short weekday ("Sun".."Sat") for an ISO date ("YYYY-MM-DD"). */
export const getWeekdayShort = (isoDate: string): string => {
  const d = new Date(`${isoDate}T00:00:00Z`);
  return WEEKDAYS_SHORT[d.getUTCDay()];
};

/**
 * Returns true if `parentIsoDate`'s weekday is NOT in `runningDays` (train off-day).
 * Returns false if runningDays is empty/unknown so we never show false warnings.
 */
export const isParentDateOffDay = (
  parentIsoDate: string | null | undefined,
  runningDays: string[] | null | undefined
): boolean => {
  if (!parentIsoDate || !Array.isArray(runningDays) || runningDays.length === 0) {
    return false;
  }
  const dayLower = getWeekdayShort(parentIsoDate).toLowerCase();
  return !runningDays.some((d) => d.trim().toLowerCase() === dayLower);
};

// Bangladesh Railway advance booking window transition (official notice):
// - Up to 28 Dec 2026: 10 days ahead
// - 29–31 Dec 2026: transition freeze (no new dates open; max stays 07 Jan 2027)
// - From 01 Jan 2027 onward: 7 days ahead (on 01 Jan 2027, 08 Jan 2027 opens at 8:00 AM)
export const OLD_BOOKING_WINDOW_DAYS = 10;
export const NEW_BOOKING_WINDOW_DAYS = 7;
export const NEW_WINDOW_EFFECTIVE_DATE = "2027-01-01";
export const FREEZE_MAX_JOURNEY_DATE = "2027-01-07";

/** Latest journey date ("YYYY-MM-DD") currently open for booking on `todayDhaka`. */
export const maxBookableIsoDate = (todayDhakaOverride?: string): string => {
  const today =
    todayDhakaOverride ??
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

  if (today <= "2026-12-28") {
    return shiftIsoDate(today, OLD_BOOKING_WINDOW_DAYS);
  }
  if (today < NEW_WINDOW_EFFECTIVE_DATE) {
    return FREEZE_MAX_JOURNEY_DATE;
  }
  return shiftIsoDate(today, NEW_BOOKING_WINDOW_DAYS);
};

/** True if `isoDate` ("YYYY-MM-DD") is further ahead than tickets can be booked. */
export const isIsoDateBeyondBookingWindow = (
  isoDate: string,
  todayDhakaOverride?: string
): boolean => isoDate > maxBookableIsoDate(todayDhakaOverride);

/** Date ("DD-Mon-YYYY") when tickets for `isoDate` open for booking. */
export const bookingOpensOnDate = (isoDate: string): string => {
  if (isoDate <= FREEZE_MAX_JOURNEY_DATE) {
    return isoToRailwayDate(shiftIsoDate(isoDate, -OLD_BOOKING_WINDOW_DAYS));
  }
  return isoToRailwayDate(shiftIsoDate(isoDate, -NEW_BOOKING_WINDOW_DAYS));
};
