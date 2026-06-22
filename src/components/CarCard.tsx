"use client";

import { areDatesValid, calculateRentalDays, calculateTotalPrice } from "@/lib/cars";
import { getCarImages } from "@/lib/car-images";
import { formatRentalDuration, type RentalPeriodInput } from "@/lib/datetime";
import type { CarCategory, CustomerCar } from "@/lib/types";
import { CarImageGallery } from "./CarImageGallery";

interface CarCardProps {
  car: CustomerCar;
  rentalPeriod: RentalPeriodInput;
  onBook: (car: CustomerCar) => void;
}

const categoryLabels: Record<CarCategory, string> = {
  economy: "Economy",
  suv: "SUV",
  luxury: "Luxury",
  sports: "Sports",
};

const categoryAccent: Record<CarCategory, string> = {
  economy: "from-emerald-500/20 to-transparent",
  suv: "from-blue-500/20 to-transparent",
  luxury: "from-amber-500/30 to-transparent",
  sports: "from-red-500/20 to-transparent",
};

export function CarCard({ car, rentalPeriod, onBook }: CarCardProps) {
  const hasValidPeriod = areDatesValid(rentalPeriod);
  const days = hasValidPeriod ? calculateRentalDays(rentalPeriod) : 0;
  const total = hasValidPeriod ? calculateTotalPrice(car.pricePerDay, rentalPeriod) : null;
  const images = getCarImages(car);

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-border bg-surface transition duration-300 hover:border-accent/50 hover:shadow-[0_0_40px_rgba(225,6,0,0.12)]">
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${categoryAccent[car.category]} opacity-0 transition group-hover:opacity-100`} />

      <div className="relative flex flex-col md:flex-row">
        <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden md:w-72 lg:w-80">
          <CarImageGallery
            images={images}
            alt={`${car.brand} ${car.name}`}
            className="absolute inset-0 h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-black/40" />
          <span className="absolute left-4 top-4 rounded-md bg-black/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest backdrop-blur-sm">
            {categoryLabels[car.category]}
          </span>
          <span className="absolute right-4 top-4 rounded-md bg-accent/90 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
            Available
          </span>
        </div>

        <div className="relative flex flex-1 flex-col justify-between p-5 md:p-6">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
                  {car.brand}
                </p>
                <h3 className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-bold leading-tight">
                  {car.name}
                </h3>
              </div>

              <div className="rounded-xl border border-border bg-background/80 px-4 py-2 text-right backdrop-blur-sm">
                {hasValidPeriod ? (
                  <>
                    <p className="font-[family-name:var(--font-syne)] text-2xl font-bold text-accent">
                      €{total}
                    </p>
                    <p className="text-[11px] text-muted">
                      {formatRentalDuration(days)} · €{car.pricePerDay}/day
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-[family-name:var(--font-syne)] text-2xl font-bold text-accent">
                      €{car.pricePerDay}
                    </p>
                    <p className="text-[11px] text-muted">per day</p>
                  </>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {[car.seats + " seats", car.transmission, car.fuel].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-border bg-background/60 px-3 py-1 text-xs text-muted"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <button
            onClick={() => onBook(car)}
            disabled={!hasValidPeriod}
            className="mt-6 w-full rounded-xl bg-accent py-3 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 md:mt-5 md:w-auto md:px-8"
          >
            {hasValidPeriod ? `Book for €${total}` : "Pick dates to see price"}
          </button>
        </div>
      </div>
    </article>
  );
}
