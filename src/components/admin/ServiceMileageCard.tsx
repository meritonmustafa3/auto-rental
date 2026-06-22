"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import type { CarWithDisplay } from "@/lib/types";
import {
  getServiceMileageSummary,
  type ServiceMileageInfo,
  type ServiceMileageStatus,
} from "@/lib/service-mileage";
import { PanelCard, buttonGhost, buttonPrimary } from "./AdminUi";

const statusStyles: Record<
  ServiceMileageStatus,
  { bar: string; badge: string; label: string }
> = {
  overdue: {
    bar: "bg-red-500",
    badge: "bg-red-500/20 text-red-400",
    label: "Service overdue",
  },
  due_soon: {
    bar: "bg-orange-500",
    badge: "bg-orange-500/20 text-orange-400",
    label: "Due soon",
  },
  ok: {
    bar: "bg-green-500",
    badge: "bg-green-500/20 text-green-400",
    label: "OK",
  },
};

export function ServiceMileageCard({
  cars,
  onRefresh,
}: {
  cars: CarWithDisplay[];
  onRefresh: () => void;
}) {
  const summary = useMemo(() => getServiceMileageSummary(cars), [cars]);
  const [servicingId, setServicingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const needsAttention = summary.items.filter((i) => i.status !== "ok");
  const displayItems = needsAttention.length > 0 ? needsAttention : summary.items;

  async function markServiced(carId: string) {
    setServicingId(carId);
    setError("");
    try {
      const res = await fetch(`/api/admin/cars/${carId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markServiced: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to mark serviced");
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to mark serviced");
    } finally {
      setServicingId(null);
    }
  }

  return (
    <PanelCard className="flex h-full min-h-0 flex-col overflow-hidden !p-0">
      <div className="shrink-0 border-b border-border bg-background/40 p-5">
        <h3 className="font-[family-name:var(--font-syne)] text-xl font-bold">
          Service mileage
        </h3>
        <p className="mt-1 text-sm text-muted">
          Odometer vs next oil change — flagged when over the km limit.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-red-500/20 px-3 py-1 text-xs font-medium text-red-400">
            {summary.overdue} overdue
          </span>
          <span className="rounded-full bg-orange-500/20 px-3 py-1 text-xs font-medium text-orange-400">
            {summary.dueSoon} due soon
          </span>
          <span className="rounded-full bg-green-500/20 px-3 py-1 text-xs font-medium text-green-400">
            {summary.ok} OK
          </span>
        </div>
      </div>

      {error && <p className="shrink-0 px-5 pt-4 text-sm text-red-400">{error}</p>}

      <div className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
        {displayItems.map((item) => (
          <ServiceMileageRow
            key={item.carId}
            item={item}
            loading={servicingId === item.carId}
            onMarkServiced={() => markServiced(item.carId)}
          />
        ))}
      </div>

      {needsAttention.length > 0 && summary.ok > 0 && (
        <p className="shrink-0 border-t border-border px-5 py-3 text-xs text-muted">
          Showing {needsAttention.length} car{needsAttention.length === 1 ? "" : "s"} needing
          attention. {summary.ok} other model{summary.ok === 1 ? "" : "s"} within limits.
        </p>
      )}
    </PanelCard>
  );
}

function ServiceMileageRow({
  item,
  loading,
  onMarkServiced,
}: {
  item: ServiceMileageInfo;
  loading: boolean;
  onMarkServiced: () => void;
}) {
  const styles = statusStyles[item.status];
  const progressWidth = Math.min(100, item.progressPercent);

  return (
    <div className="flex flex-col gap-3 p-4 xl:flex-row xl:items-center xl:justify-between xl:gap-4">
      <div className="flex min-w-0 flex-1 gap-3">
        <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg">
          <Image src={item.image} alt={item.carName} fill className="object-cover" sizes="80px" />
        </div>

        <div className="min-w-0 flex-1 space-y-2">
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

          <div className="space-y-1 text-xs sm:text-sm">
            <p>
              <span className="text-muted">Now:</span>{" "}
              <span className="font-medium">{item.currentKm.toLocaleString()} km</span>
              <span className="text-muted"> · Service at </span>
              <span className="font-medium">{item.nextServiceKm.toLocaleString()} km</span>
            </p>
            <p className="text-muted">
              {item.status === "overdue"
                ? `${Math.abs(item.kmUntilService).toLocaleString()} km over limit`
                : `${item.kmUntilService.toLocaleString()} km remaining`}
            </p>
          </div>

          <div className="h-1.5 overflow-hidden rounded-full bg-border">
            <div
              className={`h-full rounded-full transition-all ${styles.bar}`}
              style={{ width: `${progressWidth}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap gap-2 xl:flex-col xl:items-end">
        {(item.status === "overdue" || item.status === "due_soon") && (
          <button
            onClick={onMarkServiced}
            disabled={loading}
            className={`${buttonPrimary} text-xs`}
          >
            {loading ? "Saving..." : "Mark serviced"}
          </button>
        )}
        {item.status === "ok" && (
          <button onClick={onMarkServiced} disabled={loading} className={`${buttonGhost} text-xs`}>
            {loading ? "..." : "Reset interval"}
          </button>
        )}
      </div>
    </div>
  );
}
