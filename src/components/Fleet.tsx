"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_PICKUP_TIME,
  DEFAULT_RETURN_TIME,
  combineDateTime,
  getAvailableReturnTimes,
  isRentalPeriodValid,
  suggestReturnDate,
  toStorageDatetime,
  type RentalPeriodInput,
} from "@/lib/datetime";
import type { CustomerCar } from "@/lib/types";
import { CarCard } from "./CarCard";
import { BookingModal } from "./BookingModal";
import { DateSearchBar } from "./DateSearchBar";

const filters = [
  { id: "all", label: "All cars" },
  { id: "economy", label: "Economy" },
  { id: "suv", label: "SUV" },
  { id: "luxury", label: "Luxury" },
  { id: "sports", label: "Sports" },
] as const;

function ensureValidReturnPeriod(
  pickupDate: string,
  pickupTime: string,
  returnDate: string,
  returnTime: string
): { returnDate: string; returnTime: string } {
  if (!pickupDate) return { returnDate, returnTime };

  let nextReturnDate = returnDate;
  let nextReturnTime = returnTime;

  if (!nextReturnDate) {
    nextReturnDate = suggestReturnDate(pickupDate);
  }

  const period = {
    pickupDate,
    pickupTime,
    returnDate: nextReturnDate,
    returnTime: nextReturnTime,
  };

  if (!isRentalPeriodValid(period)) {
    const sameDay = nextReturnDate === pickupDate;
    const availableTimes = getAvailableReturnTimes(pickupTime, sameDay);

    if (sameDay && availableTimes.length === 0) {
      nextReturnDate = suggestReturnDate(pickupDate);
      nextReturnTime = DEFAULT_RETURN_TIME;
    } else if (!availableTimes.includes(nextReturnTime)) {
      nextReturnTime = availableTimes.includes(DEFAULT_RETURN_TIME)
        ? DEFAULT_RETURN_TIME
        : availableTimes[0] ?? DEFAULT_RETURN_TIME;
    }

    if (
      combineDateTime(nextReturnDate, nextReturnTime) <= combineDateTime(pickupDate, pickupTime)
    ) {
      nextReturnDate = suggestReturnDate(pickupDate);
      nextReturnTime = DEFAULT_RETURN_TIME;
    }
  }

  return { returnDate: nextReturnDate, returnTime: nextReturnTime };
}

export function Fleet() {
  const [cars, setCars] = useState<CustomerCar[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [selectedCar, setSelectedCar] = useState<CustomerCar | null>(null);
  const [pickupDate, setPickupDate] = useState("");
  const [pickupTime, setPickupTime] = useState(DEFAULT_PICKUP_TIME);
  const [returnDate, setReturnDate] = useState("");
  const [returnTime, setReturnTime] = useState(DEFAULT_RETURN_TIME);

  function handlePickupDateChange(date: string) {
    setPickupDate(date);
    const adjusted = ensureValidReturnPeriod(date, pickupTime, returnDate, returnTime);
    setReturnDate(adjusted.returnDate);
    setReturnTime(adjusted.returnTime);
  }

  function handlePickupTimeChange(time: string) {
    setPickupTime(time);
    if (!pickupDate) return;
    const adjusted = ensureValidReturnPeriod(pickupDate, time, returnDate, returnTime);
    setReturnDate(adjusted.returnDate);
    setReturnTime(adjusted.returnTime);
  }

  function handleReturnDateChange(date: string) {
    const adjusted = ensureValidReturnPeriod(pickupDate, pickupTime, date, returnTime);
    setReturnDate(adjusted.returnDate);
    setReturnTime(adjusted.returnTime);
  }

  function handleReturnTimeChange(time: string) {
    setReturnTime(time);
  }

  const rentalPeriod: RentalPeriodInput = {
    pickupDate,
    pickupTime,
    returnDate,
    returnTime,
  };

  const hasValidPeriod = isRentalPeriodValid(rentalPeriod);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (hasValidPeriod) {
      params.set("pickupDate", toStorageDatetime(pickupDate, pickupTime));
      params.set("returnDate", toStorageDatetime(returnDate, returnTime));
    }
    const query = params.toString();
    fetch(`/api/cars${query ? `?${query}` : ""}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setCars(data);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pickupDate, pickupTime, returnDate, returnTime, hasValidPeriod]);

  const filtered =
    filter === "all" ? cars : cars.filter((c) => c.category === filter);

  return (
    <section id="fleet" className="relative overflow-hidden py-24">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_rgba(225,6,0,0.08)_0%,_transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent,rgba(0,0,0,0.35))]" />

      <div className="relative mx-auto max-w-7xl px-6">
        <div className="mb-10 max-w-2xl">
          <p className="mb-2 text-sm uppercase tracking-[0.3em] text-accent">Our fleet</p>
          <h2 className="font-[family-name:var(--font-syne)] text-4xl font-bold md:text-5xl">
            Find your perfect drive
          </h2>
          <p className="mt-4 text-muted">
            Choose your dates on the left, browse available cars on the right, and book in one step.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[320px_1fr] xl:grid-cols-[360px_1fr]">
          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <DateSearchBar
              variant="sidebar"
              pickupDate={pickupDate}
              pickupTime={pickupTime}
              returnDate={returnDate}
              returnTime={returnTime}
              onPickupDateChange={handlePickupDateChange}
              onPickupTimeChange={handlePickupTimeChange}
              onReturnDateChange={handleReturnDateChange}
              onReturnTimeChange={handleReturnTimeChange}
            />

            <div className="rounded-2xl border border-border bg-surface p-4">
              <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">Category</p>
              <div className="flex flex-wrap gap-2">
                {filters.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFilter(f.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      filter === f.id
                        ? "bg-accent text-white"
                        : "border border-border text-muted hover:border-accent hover:text-foreground"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-center text-xs text-muted lg:text-left">
              {filtered.length} model{filtered.length === 1 ? "" : "s"} ·{" "}
              {filtered.reduce((sum, car) => sum + car.availableUnits, 0)} units available
            </p>
          </aside>

          <div className="space-y-5">
            {loading ? (
              <div className="rounded-2xl border border-border bg-surface py-20 text-center text-muted">
                Loading fleet...
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-surface/50 py-20 text-center text-muted">
                No cars available right now. Check back soon.
              </div>
            ) : (
              filtered.map((car) => (
                <CarCard
                  key={car.id}
                  car={car}
                  rentalPeriod={rentalPeriod}
                  onBook={setSelectedCar}
                />
              ))
            )}
          </div>
        </div>
      </div>

      <BookingModal
        car={selectedCar}
        rentalPeriod={rentalPeriod}
        onClose={() => setSelectedCar(null)}
      />
    </section>
  );
}
