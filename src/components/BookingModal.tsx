"use client";

import { useEffect, useMemo, useState } from "react";
import type { Car } from "@/lib/types";
import { calculateRentalDays, calculateTotalPrice } from "@/lib/cars";
import {
  formatRentalDateTime,
  formatRentalDuration,
  toStorageDatetime,
  type RentalPeriodInput,
} from "@/lib/datetime";

interface BookingModalProps {
  car: Car | null;
  rentalPeriod: RentalPeriodInput;
  onClose: () => void;
}

export function BookingModal({ car, rentalPeriod, onClose }: BookingModalProps) {
  const [form, setForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
  });
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const licensePreview = useMemo(() => {
    if (!licenseFile) return null;
    if (licenseFile.type === "application/pdf") return null;
    return URL.createObjectURL(licenseFile);
  }, [licenseFile]);

  useEffect(() => {
    return () => {
      if (licensePreview) URL.revokeObjectURL(licensePreview);
    };
  }, [licensePreview]);

  if (!car) return null;

  const days = calculateRentalDays(rentalPeriod);
  const total = calculateTotalPrice(car.pricePerDay, rentalPeriod);
  const pickupDatetime = toStorageDatetime(rentalPeriod.pickupDate, rentalPeriod.pickupTime);
  const returnDatetime = toStorageDatetime(rentalPeriod.returnDate, rentalPeriod.returnTime);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!car || !licenseFile) return;
    setLoading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("carId", car.id);
      formData.append("customerName", form.customerName);
      formData.append("customerEmail", form.customerEmail);
      formData.append("customerPhone", form.customerPhone);
      formData.append("pickupDate", pickupDatetime);
      formData.append("returnDate", returnDatetime);
      formData.append("driverLicense", licenseFile);

      const res = await fetch("/api/bookings", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        return;
      }

      setSuccess(true);
    } catch {
      setError("Failed to submit booking. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl">
        {success ? (
          <div className="py-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent/20 text-3xl">
              ✓
            </div>
            <h3 className="font-[family-name:var(--font-syne)] text-xl font-bold">Request sent!</h3>
            <p className="mt-2 text-sm text-muted">
              We&apos;ll review your booking for €{total} and get back to you within 24 hours.
            </p>
            <button
              onClick={onClose}
              className="mt-6 rounded-xl bg-accent px-6 py-2.5 text-sm font-medium text-white"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted">{car.brand}</p>
                <h3 className="font-[family-name:var(--font-syne)] text-xl font-bold">{car.name}</h3>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1 text-muted transition hover:bg-background hover:text-foreground"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="mb-6 rounded-xl border border-accent/30 bg-accent/5 px-4 py-4">
              <div className="flex items-start justify-between gap-4 text-sm">
                <span className="text-muted">Pickup</span>
                <span className="text-right">{formatRentalDateTime(pickupDatetime)}</span>
              </div>
              <div className="mt-2 flex items-start justify-between gap-4 text-sm">
                <span className="text-muted">Return</span>
                <span className="text-right">{formatRentalDateTime(returnDatetime)}</span>
              </div>
              <div className="mt-3 border-t border-accent/20 pt-3">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs text-muted">
                      {formatRentalDuration(days)} × €{car.pricePerDay}/day
                    </p>
                    <p className="text-xs text-muted">Total price</p>
                  </div>
                  <p className="font-[family-name:var(--font-syne)] text-2xl font-bold text-accent">
                    €{total}
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted">Full name</label>
                <input
                  required
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm"
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted">Email</label>
                <input
                  required
                  type="email"
                  value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm"
                  placeholder="john@example.com"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted">Phone</label>
                <input
                  required
                  type="tel"
                  value={form.customerPhone}
                  onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm"
                  placeholder="+383 44 123 456"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted">
                  Driver license photo
                </label>
                <input
                  required
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setLicenseFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white"
                />
                <p className="mt-1.5 text-xs text-muted">
                  Photo or scan of your license · JPG, PNG, WebP, or PDF · max 8 MB
                </p>
                {licensePreview && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={licensePreview}
                      alt="Driver license preview"
                      className="max-h-40 w-full object-contain bg-background"
                    />
                  </div>
                )}
                {licenseFile?.type === "application/pdf" && (
                  <p className="mt-2 text-xs text-accent">PDF attached: {licenseFile.name}</p>
                )}
              </div>

              {error && <p className="text-sm text-red-400">{error}</p>}

              <button
                type="submit"
                disabled={loading || !licenseFile}
                className="w-full rounded-xl bg-accent py-3 text-sm font-medium text-white transition hover:bg-accent-hover disabled:opacity-50"
              >
                {loading ? "Submitting..." : `Confirm request · €${total}`}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
