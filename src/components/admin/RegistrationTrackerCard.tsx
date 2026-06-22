"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import type { CarWithDisplay } from "@/lib/types";
import {
  computeRenewedRegistration,
  formatRegistrationDate,
  getRegistrationSummary,
  type RegistrationInfo,
  type RegistrationStatus,
} from "@/lib/registration";
import { DateInput } from "../DateInput";
import { PanelCard, buttonGhost, buttonPrimary } from "./AdminUi";

const statusStyles: Record<
  RegistrationStatus,
  { badge: string; label: string }
> = {
  expired: {
    badge: "bg-red-500/20 text-red-400",
    label: "Expired",
  },
  expiring_soon: {
    badge: "bg-orange-500/20 text-orange-400",
    label: "Expiring soon",
  },
  missing: {
    badge: "bg-yellow-500/20 text-yellow-400",
    label: "Dates not set",
  },
  ok: {
    badge: "bg-green-500/20 text-green-400",
    label: "Valid",
  },
};

export function RegistrationTrackerCard({
  cars,
  onRefresh,
}: {
  cars: CarWithDisplay[];
  onRefresh: () => void;
}) {
  const summary = useMemo(() => getRegistrationSummary(cars), [cars]);
  const [editingItem, setEditingItem] = useState<RegistrationInfo | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const needsAttention = summary.items.filter((i) => i.status !== "ok");
  const displayItems = needsAttention.length > 0 ? needsAttention : summary.items;

  async function renewRegistration(carId: string, years = 1) {
    setActionId(carId);
    setError("");
    try {
      const res = await fetch(`/api/admin/cars/${carId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ renewRegistration: true, renewYears: years }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to renew registration");
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to renew registration");
    } finally {
      setActionId(null);
    }
  }

  async function saveRegistrationDates(
    carId: string,
    registrationDate: string | null,
    registrationExpires: string | null
  ) {
    setActionId(carId);
    setError("");
    try {
      const res = await fetch(`/api/admin/cars/${carId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registrationDate, registrationExpires }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save dates");
      setEditingItem(null);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save dates");
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelCard className="flex h-full min-h-0 flex-col overflow-hidden !p-0">
        <div className="shrink-0 border-b border-border bg-background/40 p-5">
          <h3 className="font-[family-name:var(--font-syne)] text-xl font-bold">
            Registration
          </h3>
          <p className="mt-1 text-sm text-muted">
            Registration & expiry — renew or set dates per model.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-red-500/20 px-3 py-1 text-xs font-medium text-red-400">
              {summary.expired} expired
            </span>
            <span className="rounded-full bg-orange-500/20 px-3 py-1 text-xs font-medium text-orange-400">
              {summary.expiringSoon} expiring soon
            </span>
            <span className="rounded-full bg-yellow-500/20 px-3 py-1 text-xs font-medium text-yellow-400">
              {summary.missing} not set
            </span>
            <span className="rounded-full bg-green-500/20 px-3 py-1 text-xs font-medium text-green-400">
              {summary.ok} valid
            </span>
          </div>
        </div>

        {error && <p className="shrink-0 px-5 pt-4 text-sm text-red-400">{error}</p>}

        <div className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
          {displayItems.map((item) => (
            <RegistrationRow
              key={item.carId}
              item={item}
              loading={actionId === item.carId}
              onRenew={() => renewRegistration(item.carId)}
              onEdit={() => setEditingItem(item)}
            />
          ))}
        </div>

        {needsAttention.length > 0 && summary.ok > 0 && (
          <p className="shrink-0 border-t border-border px-5 py-3 text-xs text-muted">
            Showing {needsAttention.length} car{needsAttention.length === 1 ? "" : "s"} needing
            attention. {summary.ok} other model{summary.ok === 1 ? "" : "s"} have valid registration.
          </p>
        )}
      </PanelCard>

      {editingItem && (
        <RegistrationDatesModal
          item={editingItem}
          loading={actionId === editingItem.carId}
          onClose={() => setEditingItem(null)}
          onSave={(registrationDate, registrationExpires) =>
            saveRegistrationDates(editingItem.carId, registrationDate, registrationExpires)
          }
          onRenewOneYear={() => {
            const preview = computeRenewedRegistration(editingItem, 1);
            saveRegistrationDates(
              editingItem.carId,
              preview.registrationDate,
              preview.registrationExpires
            );
          }}
        />
      )}
    </div>
  );
}

function RegistrationRow({
  item,
  loading,
  onRenew,
  onEdit,
}: {
  item: RegistrationInfo;
  loading: boolean;
  onRenew: () => void;
  onEdit: () => void;
}) {
  const styles = statusStyles[item.status];

  return (
    <div className="flex flex-col gap-3 p-4 xl:flex-row xl:items-center xl:justify-between xl:gap-4">
      <div className="flex min-w-0 flex-1 gap-3">
        <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg">
          <Image src={item.image} alt={item.carName} fill className="object-cover" sizes="80px" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-[family-name:var(--font-syne)] text-sm font-bold">
              {item.brand} {item.carName}
            </h4>
            {item.quantity > 1 && (
              <span className="text-xs text-muted">{item.quantity} units</span>
            )}
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${styles.badge}`}>
              {styles.label}
            </span>
          </div>

          <div className="mt-2 space-y-1 text-xs sm:text-sm">
            <p>
              <span className="text-muted">Registered:</span>{" "}
              <span className="font-medium">{formatRegistrationDate(item.registrationDate)}</span>
            </p>
            <p>
              <span className="text-muted">Expires:</span>{" "}
              <span className="font-medium">{formatRegistrationDate(item.registrationExpires)}</span>
            </p>
            {item.daysUntilExpiry !== null && (
              <p className="text-muted">
                {item.daysUntilExpiry < 0
                  ? `Expired ${Math.abs(item.daysUntilExpiry)} day${Math.abs(item.daysUntilExpiry) === 1 ? "" : "s"} ago`
                  : item.daysUntilExpiry === 0
                    ? "Expires today"
                    : `${item.daysUntilExpiry} day${item.daysUntilExpiry === 1 ? "" : "s"} left`}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap gap-2 xl:flex-col xl:items-end">
        <button onClick={onRenew} disabled={loading} className={`${buttonPrimary} text-xs`}>
          {loading ? "Saving..." : "Renew +1 year"}
        </button>
        <button onClick={onEdit} disabled={loading} className={`${buttonGhost} text-xs`}>
          Set dates
        </button>
      </div>
    </div>
  );
}

function RegistrationDatesModal({
  item,
  loading,
  onClose,
  onSave,
  onRenewOneYear,
}: {
  item: RegistrationInfo;
  loading: boolean;
  onClose: () => void;
  onSave: (registrationDate: string | null, registrationExpires: string | null) => void;
  onRenewOneYear: () => void;
}) {
  const [registrationDate, setRegistrationDate] = useState(item.registrationDate ?? "");
  const [registrationExpires, setRegistrationExpires] = useState(item.registrationExpires ?? "");

  const isValid =
    registrationExpires !== "" &&
    (!registrationDate || registrationExpires >= registrationDate);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <PanelCard className="w-full max-w-md">
        <h3 className="font-[family-name:var(--font-syne)] text-xl font-bold">
          Registration dates
        </h3>
        <p className="mt-1 text-sm text-muted">
          {item.brand} {item.carName}
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!isValid) return;
            onSave(registrationDate || null, registrationExpires);
          }}
          className="mt-4 space-y-4"
        >
          <DateInput
            id={`edit-reg-date-${item.carId}`}
            label="Registration date"
            value={registrationDate}
            onChange={setRegistrationDate}
          />
          <DateInput
            id={`edit-reg-expires-${item.carId}`}
            label="Registration expires"
            min={registrationDate || undefined}
            value={registrationExpires}
            onChange={setRegistrationExpires}
          />

          {registrationDate && registrationExpires && registrationExpires < registrationDate && (
            <p className="text-sm text-red-400">Expiry must be on or after registration date.</p>
          )}

          <div className="rounded-xl border border-border bg-background/60 px-4 py-3 text-sm text-muted">
            Quick renew sets registration to today and extends expiry by 1 year.
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={loading || !isValid} className={buttonPrimary}>
              {loading ? "Saving..." : "Save dates"}
            </button>
            <button
              type="button"
              onClick={onRenewOneYear}
              disabled={loading}
              className={`${buttonPrimary} !bg-green-600 !text-white hover:!bg-green-500`}
            >
              Renew +1 year
            </button>
            <button type="button" onClick={onClose} disabled={loading} className={buttonGhost}>
              Cancel
            </button>
          </div>
        </form>
      </PanelCard>
    </div>
  );
}
