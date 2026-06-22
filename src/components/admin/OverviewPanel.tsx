"use client";

import { PanelCard } from "./AdminUi";
import { ServiceMileageCard } from "./ServiceMileageCard";
import { RegistrationTrackerCard } from "./RegistrationTrackerCard";
import type { OverviewData } from "@/lib/overview";
import type { CarWithDisplay } from "@/lib/types";

export function OverviewPanel({
  stats,
  cars,
  onRefresh,
}: {
  stats: OverviewData["stats"];
  cars: CarWithDisplay[];
  onRefresh: () => void;
}) {
  const cards = [
    { label: "Available units", value: stats.availableUnits, color: "text-green-400" },
    { label: "On the road", value: stats.rentedUnits, color: "text-blue-400" },
    { label: "Reserved", value: stats.reservedUnits, color: "text-purple-400" },
    { label: "In maintenance", value: stats.maintenanceUnits, color: "text-orange-400" },
    { label: "Total fleet units", value: stats.totalUnits, color: "text-accent" },
    { label: "Saved customers", value: stats.customers, color: "text-accent" },
    { label: "Active contracts", value: stats.activeContracts, color: "text-accent" },
    { label: "Pending requests", value: stats.pendingBookings, color: "text-yellow-400" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold">Business overview</h2>
        <p className="mt-1 text-sm text-muted">
          Fleet snapshot, service mileage, and registration expiry dates.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <PanelCard key={card.label}>
            <p className="text-sm text-muted">{card.label}</p>
            <p className={`mt-1 font-[family-name:var(--font-syne)] text-3xl font-bold ${card.color}`}>
              {card.value}
            </p>
          </PanelCard>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
        <ServiceMileageCard cars={cars} onRefresh={onRefresh} />
        <RegistrationTrackerCard cars={cars} onRefresh={onRefresh} />
      </div>
    </div>
  );
}
