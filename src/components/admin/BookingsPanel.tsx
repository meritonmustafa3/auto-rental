"use client";

import { useState } from "react";
import { formatRentalDateTime } from "@/lib/datetime";
import { resolveLicenseHref } from "@/lib/file-upload-urls";
import type { Booking, BookingStatus } from "@/lib/types";
import { PanelCard, buttonPrimary, statusBadge } from "./AdminUi";

type Filter = "all" | BookingStatus;

export function BookingsPanel({
  bookings,
  onRefresh,
}: {
  bookings: Booking[];
  onRefresh: () => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const filtered = filter === "all" ? bookings : bookings.filter((b) => b.status === filter);

  async function handleAction(id: string, status: "accepted" | "rejected") {
    setActionId(id);
    setError("");
    try {
      const res = await fetch(`/api/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Action failed");
        return;
      }
      onRefresh();
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold">Website requests</h2>
        <p className="mt-1 text-sm text-muted">
          Accepting a request saves the customer and creates a contract automatically.
        </p>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="flex flex-wrap gap-2">
        {(["all", "pending", "accepted", "rejected"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-sm capitalize transition ${
              filter === f ? "bg-accent text-white" : "border border-border text-muted hover:text-foreground"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.length === 0 ? (
          <PanelCard className="text-center text-muted">No booking requests.</PanelCard>
        ) : (
          filtered.map((booking) => (
            <PanelCard key={booking.id}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-[family-name:var(--font-syne)] text-lg font-bold">{booking.carName}</h3>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${statusBadge[booking.status]}`}>
                      {booking.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {booking.customerName} · {booking.customerEmail} · {booking.customerPhone}
                  </p>
                  <p className="mt-2 text-sm">
                    {formatRentalDateTime(booking.pickupDate)} → {formatRentalDateTime(booking.returnDate)}
                    <span className="ml-3 font-medium text-accent">€{booking.totalPrice}</span>
                  </p>
                  {booking.driverLicenseUrl && (
                    <a
                      href={resolveLicenseHref(booking.driverLicenseUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 text-sm text-accent transition hover:underline"
                    >
                      View driver license
                    </a>
                  )}
                </div>
                {booking.status === "pending" && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAction(booking.id, "accepted")}
                      disabled={actionId === booking.id}
                      className={`${buttonPrimary} !bg-green-600 !text-white hover:!bg-green-500`}
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => handleAction(booking.id, "rejected")}
                      disabled={actionId === booking.id}
                      className="rounded-xl border border-red-500/50 px-5 py-2.5 text-sm text-red-400"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </PanelCard>
          ))
        )}
      </div>
    </div>
  );
}
