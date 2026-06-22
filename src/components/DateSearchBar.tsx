"use client";

import {
  calculateRentalDays,
  formatPeriodLabel,
  formatRentalDuration,
  formatTimeLabel,
  getAvailableReturnTimes,
  getLocalToday,
  isRentalPeriodValid,
  RENTAL_TIME_OPTIONS,
} from "@/lib/datetime";
import { DateInput } from "./DateInput";

interface DateSearchBarProps {
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  onPickupDateChange: (date: string) => void;
  onPickupTimeChange: (time: string) => void;
  onReturnDateChange: (date: string) => void;
  onReturnTimeChange: (time: string) => void;
  variant?: "default" | "sidebar";
}

function TimeSelect({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: string[];
  onChange: (time: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-muted">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
      >
        {options.map((time) => (
          <option key={time} value={time}>
            {formatTimeLabel(time)}
          </option>
        ))}
      </select>
    </div>
  );
}

export function DateSearchBar({
  pickupDate,
  pickupTime,
  returnDate,
  returnTime,
  onPickupDateChange,
  onPickupTimeChange,
  onReturnDateChange,
  onReturnTimeChange,
  variant = "default",
}: DateSearchBarProps) {
  const today = getLocalToday();
  const period = { pickupDate, pickupTime, returnDate, returnTime };
  const periodValid = isRentalPeriodValid(period);
  const days = periodValid ? calculateRentalDays(period) : 0;
  const sameDay = pickupDate && returnDate && pickupDate === returnDate;
  const returnTimeOptions = getAvailableReturnTimes(pickupTime, !!sameDay);
  const isSidebar = variant === "sidebar";

  return (
    <div
      className={
        isSidebar
          ? "rounded-2xl border border-border bg-surface p-5"
          : "mx-auto mb-12 max-w-4xl rounded-2xl border border-border bg-surface p-5 md:p-6"
      }
    >
      <p className={`mb-4 text-sm font-medium ${isSidebar ? "" : "text-center"}`}>
        When do you need the car?
      </p>

      <div className={`grid gap-4 ${isSidebar ? "grid-cols-1" : "sm:grid-cols-2"}`}>
        <div className="rounded-xl border border-border bg-background/50 p-4">
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-accent">Pickup</p>
          <div className="grid gap-3">
            <DateInput id="pickup-date" label="Date" min={today} value={pickupDate} onChange={onPickupDateChange} />
            <TimeSelect
              id="pickup-time"
              label="Time"
              value={pickupTime}
              options={[...RENTAL_TIME_OPTIONS]}
              onChange={onPickupTimeChange}
            />
          </div>
        </div>

        <div className="rounded-xl border border-border bg-background/50 p-4">
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-accent">Return</p>
          <div className="grid gap-3">
            <DateInput
              id="return-date"
              label="Date"
              min={pickupDate || today}
              value={returnDate}
              onChange={onReturnDateChange}
            />
            <TimeSelect
              id="return-time"
              label="Time"
              value={returnTime}
              options={returnTimeOptions.length > 0 ? returnTimeOptions : [...RENTAL_TIME_OPTIONS]}
              onChange={onReturnTimeChange}
            />
          </div>
        </div>
      </div>

      {periodValid ? (
        <div className="mt-4 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3">
          <p className="font-[family-name:var(--font-syne)] text-lg font-bold text-accent">
            {formatRentalDuration(days)}
          </p>
          <p className="mt-1 text-xs text-muted">{formatPeriodLabel(period)}</p>
        </div>
      ) : (
        <p className={`mt-4 text-sm text-muted ${isSidebar ? "" : "text-center"}`}>
          Select dates &amp; times to unlock prices.
        </p>
      )}
    </div>
  );
}
