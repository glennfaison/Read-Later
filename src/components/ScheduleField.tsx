"use client";

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import {
  DEFAULT_UNLOCK_TIME,
  combineDateAndTime,
  formatScheduleCompact,
  formatScheduleSummary,
  isFutureUnlock,
  nextFestiveDate,
  parseLocalValue,
  splitTime,
  toLocalValue,
  type Meridiem,
  type TimeParts,
} from "@/lib/schedule";

export type ScheduleValue = { unlockAt: string; sendNow: boolean };

type Props = ScheduleValue & {
  onChange: (value: ScheduleValue) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disabled?: boolean;
  invalid?: boolean;
};

const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
const MINUTE_STEPS = Array.from({ length: 12 }, (_, index) => index * 5);

function ClockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

/**
 * "When should it open?" as a compact button that opens a popover with the
 * festive presets, Send now, and a calendar + time picker. The picker is
 * rendered by the app rather than the browser, so it looks the same for
 * everyone.
 */
export function ScheduleField({
  unlockAt,
  sendNow,
  onChange,
  open,
  onOpenChange,
  disabled = false,
  invalid = false,
}: Props) {
  const [now] = useState(() => new Date());
  const selected = parseLocalValue(unlockAt) ?? undefined;
  const [time, setTime] = useState<TimeParts>(() =>
    selected ? splitTime(selected) : DEFAULT_UNLOCK_TIME,
  );
  const [month, setMonth] = useState<Date>(() => selected ?? new Date());

  const inFuture = unlockAt !== "" && isFutureUnlock(unlockAt);
  const label = sendNow
    ? "Send now"
    : selected
      ? formatScheduleCompact(selected, now)
      : "Set open time";

  function applyDate(date: Date, nextTime: TimeParts) {
    onChange({ unlockAt: toLocalValue(combineDateAndTime(date, nextTime)), sendNow: false });
  }

  function applyPreset(month1: number, day: number) {
    const date = nextFestiveDate(month1, day);
    setTime(DEFAULT_UNLOCK_TIME);
    setMonth(date);
    onChange({ unlockAt: toLocalValue(date), sendNow: false });
    onOpenChange(false);
  }

  function changeTime(patch: Partial<TimeParts>) {
    const next = { ...time, ...patch };
    setTime(next);
    if (selected) applyDate(selected, next);
  }

  const minutes = MINUTE_STEPS.includes(time.minute)
    ? MINUTE_STEPS
    : [...MINUTE_STEPS, time.minute].sort((a, b) => a - b);

  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={`button button-quiet schedule-trigger${selected || sendNow ? " schedule-trigger-set" : ""}${invalid ? " schedule-trigger-invalid" : ""}`}
          disabled={disabled}
        >
          <ClockIcon />
          <span>{label}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="schedule-popover"
          align="start"
          sideOffset={8}
          collisionPadding={12}
        >
          <div className="schedule-header">
            <strong>When should it open?</strong>
            <span>Your local time</span>
          </div>

          <div className="preset-row" role="group" aria-label="Quick choices">
            <button type="button" className="preset-chip" onClick={() => applyPreset(12, 25)}>
              🎄 Christmas
            </button>
            <button type="button" className="preset-chip" onClick={() => applyPreset(1, 1)}>
              ✨ New Year
            </button>
            <button
              type="button"
              className={sendNow ? "preset-chip preset-chip-active" : "preset-chip"}
              aria-pressed={sendNow}
              onClick={() => {
                onChange({ unlockAt: "", sendNow: true });
                onOpenChange(false);
              }}
            >
              Send now
            </button>
          </div>

          <DayPicker
            mode="single"
            required
            selected={selected}
            onSelect={(date) => {
              if (date) applyDate(date, time);
            }}
            month={month}
            onMonthChange={setMonth}
            startMonth={new Date(now.getFullYear(), now.getMonth())}
            endMonth={new Date(now.getFullYear() + 5, 11)}
            disabled={{ before: new Date(now.getFullYear(), now.getMonth(), now.getDate()) }}
            weekStartsOn={0}
          />

          <div className="schedule-bottom">
            <div className="schedule-time">
              <span id="schedule-time-label">Time</span>
              <div className="schedule-time-controls" role="group" aria-labelledby="schedule-time-label">
                <select
                  aria-label="Hour"
                  value={time.hour12}
                  onChange={(event) => changeTime({ hour12: Number(event.currentTarget.value) })}
                >
                  {HOURS.map((hour) => (
                    <option key={hour} value={hour}>{hour}</option>
                  ))}
                </select>
                <span aria-hidden="true">:</span>
                <select
                  aria-label="Minute"
                  value={time.minute}
                  onChange={(event) => changeTime({ minute: Number(event.currentTarget.value) })}
                >
                  {minutes.map((minute) => (
                    <option key={minute} value={minute}>{String(minute).padStart(2, "0")}</option>
                  ))}
                </select>
                <div className="schedule-meridiem" role="group" aria-label="AM or PM">
                  {(["AM", "PM"] as Meridiem[]).map((meridiem) => (
                    <button
                      key={meridiem}
                      type="button"
                      aria-pressed={time.meridiem === meridiem}
                      className={time.meridiem === meridiem ? "meridiem-active" : undefined}
                      onClick={() => changeTime({ meridiem })}
                    >
                      {meridiem}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="schedule-footer">
              <p className={selected && !inFuture ? "schedule-summary schedule-summary-error" : "schedule-summary"} role="status">
                {sendNow
                  ? "It will open as soon as it is created."
                  : !selected
                    ? "Pick a day to continue."
                    : inFuture
                      ? `Opens ${formatScheduleSummary(selected, now)}`
                      : "That time has already passed. Pick a later time."}
              </p>
              <button
                type="button"
                className="button button-primary schedule-done"
                disabled={!sendNow && !inFuture}
                onClick={() => onOpenChange(false)}
              >
                Done
              </button>
            </div>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
