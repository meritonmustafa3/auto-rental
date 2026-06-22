"use client";

import { useState } from "react";
import Image from "next/image";
import type { CarWithDisplay } from "@/lib/types";
import {
  Field,
  PanelCard,
  buttonGhost,
  buttonPrimary,
  inputClass,
  statusBadge,
} from "./AdminUi";

export function MaintenancePanel({
  cars,
  onRefresh,
}: {
  cars: CarWithDisplay[];
  onRefresh: () => void;
}) {
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const inService = cars.filter((car) => car.maintenanceUnits > 0);
  const totalInService = cars.reduce((sum, car) => sum + car.maintenanceUnits, 0);

  async function updateMaintenance(car: CarWithDisplay, maintenanceQuantity: number) {
    setSavingId(car.id);
    setError("");
    try {
      const res = await fetch(`/api/admin/cars/${car.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ maintenanceQuantity }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setEdits((prev) => {
        const next = { ...prev };
        delete next[car.id];
        return next;
      });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update");
    } finally {
      setSavingId(null);
    }
  }

  function adjustUnits(car: CarWithDisplay, delta: number) {
    const next = Math.min(car.totalUnits, Math.max(0, car.maintenanceUnits + delta));
    updateMaintenance(car, next);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold">
          Service & maintenance
        </h2>
        <p className="mt-1 text-sm text-muted">
          Track how many units of each model are off the road for service. These units are excluded
          from customer availability.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <PanelCard>
          <p className="text-sm text-muted">Units in service</p>
          <p className="mt-1 font-[family-name:var(--font-syne)] text-3xl font-bold text-orange-400">
            {totalInService}
          </p>
        </PanelCard>
        <PanelCard>
          <p className="text-sm text-muted">Models affected</p>
          <p className="mt-1 font-[family-name:var(--font-syne)] text-3xl font-bold text-accent">
            {inService.length}
          </p>
        </PanelCard>
        <PanelCard>
          <p className="text-sm text-muted">Fleet models</p>
          <p className="mt-1 font-[family-name:var(--font-syne)] text-3xl font-bold">
            {cars.length}
          </p>
        </PanelCard>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="space-y-4">
        {cars.map((car) => {
          const editValue = edits[car.id];
          const displayMaintenance = editValue ?? String(car.maintenanceUnits);
          const hasChange =
            editValue !== undefined && Number(editValue) !== car.maintenanceUnits;

          return (
            <PanelCard key={car.id} className="overflow-hidden !p-0">
              <div className="flex flex-col md:flex-row">
                <div className="relative h-36 w-full shrink-0 md:h-auto md:w-48">
                  <Image
                    src={car.image}
                    alt={`${car.brand} ${car.name}`}
                    fill
                    className="object-cover"
                    sizes="200px"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent md:bg-gradient-to-r" />
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-accent">{car.brand}</p>
                      <h3 className="font-[family-name:var(--font-syne)] text-lg font-bold">
                        {car.name}
                      </h3>
                      <p className="mt-1 text-sm text-muted">
                        {car.totalUnits} total · {car.availableUnits} available · {car.bookedUnits}{" "}
                        booked
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${
                        statusBadge[car.maintenanceUnits > 0 ? "maintenance" : car.displayStatus]
                      }`}
                    >
                      {car.maintenanceUnits > 0
                        ? `${car.maintenanceUnits} in service`
                        : car.displayStatus}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-end gap-3">
                    <Field label={`Units in maintenance (max ${car.totalUnits})`}>
                      <input
                        className={`${inputClass} w-28`}
                        type="number"
                        min="0"
                        max={car.totalUnits}
                        value={displayMaintenance}
                        onChange={(e) =>
                          setEdits({ ...edits, [car.id]: e.target.value })
                        }
                      />
                    </Field>

                    <button
                      onClick={() => adjustUnits(car, -1)}
                      disabled={savingId === car.id || car.maintenanceUnits <= 0}
                      className={buttonGhost}
                    >
                      −1
                    </button>
                    <button
                      onClick={() => adjustUnits(car, 1)}
                      disabled={
                        savingId === car.id || car.maintenanceUnits >= car.totalUnits
                      }
                      className={buttonGhost}
                    >
                      +1
                    </button>
                    <button
                      onClick={() => {
                        const value = Math.min(
                          car.totalUnits,
                          Math.max(0, Number(displayMaintenance))
                        );
                        updateMaintenance(car, value);
                      }}
                      disabled={savingId === car.id || !hasChange}
                      className={buttonPrimary}
                    >
                      {savingId === car.id ? "Saving..." : "Save"}
                    </button>
                    {car.maintenanceUnits > 0 && (
                      <button
                        onClick={() => updateMaintenance(car, 0)}
                        disabled={savingId === car.id}
                        className={`${buttonGhost} hover:border-green-500/50 hover:text-green-400`}
                      >
                        Mark all available
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </PanelCard>
          );
        })}
      </div>
    </div>
  );
}
