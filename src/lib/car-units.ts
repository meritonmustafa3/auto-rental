import type { Car, CarUnitDetails } from "./types";

export function emptyCarUnit(): CarUnitDetails {
  return { serialNumber: "", licensePlate: "" };
}

export function resizeUnitDetails(
  units: CarUnitDetails[] | undefined,
  quantity: number
): CarUnitDetails[] {
  const safeQty = Math.max(1, quantity);
  const existing = units ?? [];
  const result: CarUnitDetails[] = [];

  for (let i = 0; i < safeQty; i++) {
    result.push({
      serialNumber: existing[i]?.serialNumber?.trim() ?? "",
      licensePlate: existing[i]?.licensePlate?.trim() ?? "",
    });
  }

  return result;
}

export function normalizeUnitDetails(
  car: { quantity?: number; unitDetails?: CarUnitDetails[] }
): CarUnitDetails[] {
  return resizeUnitDetails(car.unitDetails, car.quantity ?? 1);
}

export function formatUnitDetailsSummary(units: CarUnitDetails[]): string | null {
  const filled = units.filter((u) => u.serialNumber || u.licensePlate);
  if (filled.length === 0) return null;

  return filled
    .map((u) => {
      const parts: string[] = [];
      if (u.licensePlate) parts.push(u.licensePlate);
      if (u.serialNumber) parts.push(`#${u.serialNumber}`);
      return parts.join(" · ");
    })
    .join(" | ");
}

export function unitDetailsEqual(a: CarUnitDetails[], b: CarUnitDetails[]): boolean {
  if (a.length !== b.length) return false;
  return a.every(
    (unit, i) =>
      unit.serialNumber === b[i].serialNumber && unit.licensePlate === b[i].licensePlate
  );
}
