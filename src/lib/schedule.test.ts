import { describe, expect, it } from "vitest";
import {
  combineDateAndTime,
  formatScheduleCompact,
  formatScheduleSummary,
  isFutureUnlock,
  nextFestiveDate,
  parseLocalValue,
  splitTime,
  toLocalValue,
} from "./schedule";

describe("local value round trip", () => {
  it("formats and parses the same local date-time", () => {
    const date = new Date(2030, 11, 25, 9, 5);
    expect(toLocalValue(date)).toBe("2030-12-25T09:05");
    expect(parseLocalValue("2030-12-25T09:05")?.getTime()).toBe(date.getTime());
  });

  it("rejects malformed and impossible values instead of rolling them over", () => {
    expect(parseLocalValue("")).toBeNull();
    expect(parseLocalValue("2030-12-25")).toBeNull();
    expect(parseLocalValue("2030-12-25 09:05")).toBeNull();
    expect(parseLocalValue("2030-02-31T10:00")).toBeNull();
    expect(parseLocalValue("2030-12-25T25:00")).toBeNull();
    expect(parseLocalValue("2030-12-25T10:75")).toBeNull();
  });
});

describe("12-hour clock conversion", () => {
  const day = new Date(2030, 5, 15);

  it("treats 12 AM as midnight and 12 PM as noon", () => {
    expect(combineDateAndTime(day, { hour12: 12, minute: 0, meridiem: "AM" }).getHours()).toBe(0);
    expect(combineDateAndTime(day, { hour12: 12, minute: 30, meridiem: "PM" }).getHours()).toBe(12);
  });

  it("converts ordinary morning and evening times", () => {
    expect(combineDateAndTime(day, { hour12: 1, minute: 5, meridiem: "AM" }).getHours()).toBe(1);
    expect(combineDateAndTime(day, { hour12: 11, minute: 55, meridiem: "PM" }).getHours()).toBe(23);
  });

  it("keeps the calendar day and drops seconds", () => {
    const result = combineDateAndTime(new Date(2030, 5, 15, 17, 44, 31), {
      hour12: 6,
      minute: 15,
      meridiem: "PM",
    });
    expect(toLocalValue(result)).toBe("2030-06-15T18:15");
    expect(result.getSeconds()).toBe(0);
  });

  it("splits back into the same parts for every hour of the day", () => {
    for (let hours = 0; hours < 24; hours += 1) {
      const date = new Date(2030, 5, 15, hours, 20);
      const parts = splitTime(date);
      expect(combineDateAndTime(date, parts).getTime()).toBe(date.getTime());
    }
    expect(splitTime(new Date(2030, 0, 1, 0, 0))).toEqual({ hour12: 12, minute: 0, meridiem: "AM" });
    expect(splitTime(new Date(2030, 0, 1, 12, 0))).toEqual({ hour12: 12, minute: 0, meridiem: "PM" });
  });
});

describe("festive presets", () => {
  it("uses this year's date at noon when it is still ahead", () => {
    const now = new Date(2030, 5, 1, 9, 0);
    expect(toLocalValue(nextFestiveDate(12, 25, now))).toBe("2030-12-25T12:00");
  });

  it("rolls to next year once the date has passed", () => {
    const now = new Date(2030, 11, 26, 9, 0);
    expect(toLocalValue(nextFestiveDate(12, 25, now))).toBe("2031-12-25T12:00");
    expect(toLocalValue(nextFestiveDate(1, 1, now))).toBe("2031-01-01T12:00");
  });

  it("rolls over when the moment is exactly now", () => {
    const now = new Date(2030, 11, 25, 12, 0);
    expect(toLocalValue(nextFestiveDate(12, 25, now))).toBe("2031-12-25T12:00");
  });
});

describe("future check and summary", () => {
  const now = new Date(2030, 5, 15, 12, 0);

  it("only accepts valid times after now", () => {
    expect(isFutureUnlock("2030-06-15T12:01", now)).toBe(true);
    expect(isFutureUnlock("2030-06-15T12:00", now)).toBe(false);
    expect(isFutureUnlock("2030-06-14T23:59", now)).toBe(false);
    expect(isFutureUnlock("garbage", now)).toBe(false);
  });

  it("adds the year only when it differs from the current one", () => {
    expect(formatScheduleSummary(new Date(2030, 11, 25, 12, 0), now)).not.toContain("2030");
    expect(formatScheduleSummary(new Date(2031, 11, 25, 12, 0), now)).toContain("2031");
    expect(formatScheduleSummary(new Date(2030, 11, 25, 12, 0), now)).toMatch(/12:00\s?PM/);
  });
});

describe("compact trigger label", () => {
  const now = new Date(2030, 5, 15, 12, 0);

  it("shows month, day and time without the weekday", () => {
    const label = formatScheduleCompact(new Date(2030, 11, 25, 15, 45), now);
    expect(label).toMatch(/Dec 25/);
    expect(label).toMatch(/3:45\s?PM/);
    expect(label).not.toMatch(/Wed|Tue|Thu|Mon|Fri|Sat|Sun/);
  });

  it("adds the year only for a different year", () => {
    expect(formatScheduleCompact(new Date(2030, 11, 25, 9, 0), now)).not.toContain("2030");
    expect(formatScheduleCompact(new Date(2031, 0, 1, 9, 0), now)).toContain("2031");
  });
});
