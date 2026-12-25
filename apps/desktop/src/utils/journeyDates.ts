const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

// "12:49 am BST" -> minutes since midnight, null if unreadable
const toMinutes = (s: string | null) => {
  const m = /^(\d{1,2}):(\d{2})\s*([ap])m/i.exec(s ?? "");
  return m ? ((+m[1] % 12) + (m[3].toLowerCase() === "p" ? 12 : 0)) * 60 + +m[2] : null;
};

/** Days after the picked date on which the train leaves each stop; null if a time is unreadable. */
export const computeDayOffsets = (stops: { arrival_time: string | null; departure_time: string | null }[]) => {
  let day = 0, prev = -1;
  const offsets: number[] = [];
  for (const [i, s] of stops.entries()) {
    for (const t of [i ? s.arrival_time : null, i < stops.length - 1 ? s.departure_time : null]) {
      if (t === null && (i === 0 || i === stops.length - 1)) continue; // ends have one time only
      const min = toMinutes(t);
      if (min === null) return null;
      if (min < prev) day++;
      prev = min;
    }
    offsets.push(day);
  }
  return offsets;
};

/** Picked "YYYY-MM-DD" + days -> "DD-Mon-YYYY" */
export const shiftedDate = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return `${String(d.getUTCDate()).padStart(2, "0")}-${MONTHS[d.getUTCMonth()]}-${d.getUTCFullYear()}`;
};

// How many days ahead tickets can be booked (counted from today in Bangladesh). Not confirmed against the eticket site.
export const BOOKING_WINDOW_DAYS = 10;

/** True if picked date + `days` is further ahead than tickets can be booked. */
export const isBeyondBookingWindow = (iso: string, days: number) => {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }); // YYYY-MM-DD
  return (Date.parse(iso) - Date.parse(today)) / 86400000 + days > BOOKING_WINDOW_DAYS;
};

/** "DD-Mon-YYYY" date to use when boarding at stop `index`; falls back to the picked date when the offsets are unknown. */
export const boardingDate = (
  iso: string | null,
  formatted: string | null,
  offsets: number[] | null,
  index: number
) => {
  const days = offsets?.[index] ?? 0;
  return days && iso ? shiftedDate(iso, days) : formatted || "";
};
