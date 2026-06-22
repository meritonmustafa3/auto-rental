"use client";

import type { CarUnitDetails } from "@/lib/types";
import { Field, inputClass } from "./AdminUi";

interface CarUnitFieldsProps {
  idPrefix: string;
  quantity: number;
  units: CarUnitDetails[];
  onChange: (units: CarUnitDetails[]) => void;
}

export function CarUnitFields({ idPrefix, quantity, units, onChange }: CarUnitFieldsProps) {
  const count = Math.max(1, quantity);

  function updateUnit(index: number, field: keyof CarUnitDetails, value: string) {
    const next = [...units];
    while (next.length < count) {
      next.push({ serialNumber: "", licensePlate: "" });
    }
    next[index] = { ...next[index], [field]: value };
    onChange(next.slice(0, count));
  }

  return (
    <div className="md:col-span-2 space-y-3">
      <p className="text-xs font-medium uppercase tracking-wider text-muted">
        Serial number &amp; plates
        {count > 1 ? ` (${count} vehicles)` : ""}
      </p>
      {Array.from({ length: count }, (_, index) => (
        <div
          key={`${idPrefix}-unit-${index}`}
          className="grid gap-3 rounded-xl border border-border bg-background/50 p-3 md:grid-cols-2"
        >
          {count > 1 && (
            <p className="md:col-span-2 text-xs font-medium text-muted">Vehicle {index + 1}</p>
          )}
          <Field label="Serial number">
            <input
              id={`${idPrefix}-serial-${index}`}
              className={inputClass}
              value={units[index]?.serialNumber ?? ""}
              onChange={(e) => updateUnit(index, "serialNumber", e.target.value)}
              placeholder="e.g. WBA123456789"
            />
          </Field>
          <Field label="License plate">
            <input
              id={`${idPrefix}-plate-${index}`}
              className={inputClass}
              value={units[index]?.licensePlate ?? ""}
              onChange={(e) => updateUnit(index, "licensePlate", e.target.value)}
              placeholder="e.g. 01-123-AB"
            />
          </Field>
        </div>
      ))}
    </div>
  );
}
