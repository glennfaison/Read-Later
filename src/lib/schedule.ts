/**
 * Helpers for choosing an Unlock Time. The form keeps the value as a local
 * "YYYY-MM-DDTHH:mm" string (what the API conversion already expects), and
 * these helpers translate between that and the picker's date/time parts.
 */
export type Meridiem = "AM" | "PM";

export type TimeParts = { hour12: number; minute: number; meridiem: Meridiem };

export const DEFAULT_UNLOCK_TIME: TimeParts = { hour12: 12, minute: 0, meridiem: "PM" };

const pad = (value: number) => String(value).padStart(2, "0");

export function toLocalValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const LOCAL_VALUE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** Parses a local value; returns null for anything malformed or impossible. */
export function parseLocalValue(value: string): Date | null {
  const match = LOCAL_VALUE.exec(value);
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  // Reject overflow such as Feb 31 or 25:00, which Date silently rolls over.
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    return null;
  }
  return date;
}

export function splitTime(date: Date): TimeParts {
  const hours = date.getHours();
  return {
    hour12: hours % 12 === 0 ? 12 : hours % 12,
    minute: date.getMinutes(),
    meridiem: hours >= 12 ? "PM" : "AM",
  };
}

/** Applies a 12-hour clock time to a calendar day (12 AM is 00:xx, 12 PM is 12:xx). */
export function combineDateAndTime(day: Date, { hour12, minute, meridiem }: TimeParts): Date {
  const hours = (hour12 % 12) + (meridiem === "PM" ? 12 : 0);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minute, 0, 0);
}

/** The next occurrence of a month/day at the default time, rolling to next year once passed. */
export function nextFestiveDate(month: number, day: number, now = new Date()): Date {
  let year = now.getFullYear();
  let date = combineDateAndTime(new Date(year, month - 1, day), DEFAULT_UNLOCK_TIME);
  if (date.getTime() <= now.getTime()) {
    year += 1;
    date = combineDateAndTime(new Date(year, month - 1, day), DEFAULT_UNLOCK_TIME);
  }
  return date;
}

export function isFutureUnlock(value: string, now = new Date()): boolean {
  const date = parseLocalValue(value);
  return date !== null && date.getTime() > now.getTime();
}

/** e.g. "Sat, Dec 25, 12:00 PM" (adds the year when it is not the current one). */
export function formatScheduleSummary(date: Date, now = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" as const } : {}),
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

/** e.g. "Dec 25, 12:00 PM" for the compact trigger label. */
export function formatScheduleCompact(date: Date, now = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" as const } : {}),
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}
