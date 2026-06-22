import type { Car, Contract } from "./types";

export function periodsOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return new Date(aStart) < new Date(bEnd) && new Date(bStart) < new Date(aEnd);
}

export function normalizeCarUnits(car: Car): { quantity: number; maintenanceQuantity: number } {
  const quantity = car.quantity ?? 1;
  let maintenanceQuantity = car.maintenanceQuantity ?? 0;
  if (car.status === "maintenance" && maintenanceQuantity === 0) {
    maintenanceQuantity = quantity;
  }
  return {
    quantity,
    maintenanceQuantity: Math.min(maintenanceQuantity, quantity),
  };
}

export function countOverlappingActiveContracts(
  contracts: Contract[],
  carId: string,
  periodStart: string,
  periodEnd: string
): number {
  return contracts.filter(
    (c) =>
      c.carId === carId &&
      c.status === "active" &&
      periodsOverlap(c.pickupDate, c.returnDate, periodStart, periodEnd)
  ).length;
}

export function getUnitAvailability(
  car: Car,
  contracts: Contract[],
  period?: { pickupDate: string; returnDate: string }
) {
  const { quantity, maintenanceQuantity } = normalizeCarUnits(car);
  const rentable = Math.max(0, quantity - maintenanceQuantity);

  const periodStart = period?.pickupDate ?? new Date().toISOString();
  const periodEnd = period?.returnDate ?? periodStart;

  const booked = countOverlappingActiveContracts(
    contracts,
    car.id,
    periodStart,
    periodEnd
  );

  return {
    total: quantity,
    inMaintenance: maintenanceQuantity,
    booked,
    available: Math.max(0, rentable - booked),
    rentable,
  };
}

export function getFleetDisplayStatus(
  car: Car,
  contracts: Contract[]
): "available" | "rented" | "reserved" | "maintenance" {
  const { total, inMaintenance, available, booked } = getUnitAvailability(car, contracts);

  if (inMaintenance >= total) return "maintenance";
  if (available <= 0) {
    const now = Date.now();
    const hasCurrentRental = contracts.some(
      (c) =>
        c.carId === car.id &&
        c.status === "active" &&
        new Date(c.pickupDate).getTime() <= now &&
        now <= new Date(c.returnDate).getTime()
    );
    return hasCurrentRental || booked > 0 ? "rented" : "reserved";
  }
  return "available";
}
