import type { Car } from "./types";

export const REGISTRATION_DUE_SOON_DAYS = 30;

export type RegistrationStatus = "missing" | "expired" | "expiring_soon" | "ok";

export interface RegistrationInfo {
  carId: string;
  carName: string;
  brand: string;
  image: string;
  quantity: number;
  registrationDate: string | null;
  registrationExpires: string | null;
  daysUntilExpiry: number | null;
  status: RegistrationStatus;
}

export function isValidDateYmd(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function parseDateYmd(ymd: string): Date {
  const [year, month, day] = ymd.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function formatRegistrationDate(ymd: string | null): string {
  if (!ymd) return "Not set";
  return parseDateYmd(ymd).toLocaleDateString(undefined, {
    dateStyle: "medium",
  });
}

export function normalizeRegistrationFields(
  car: Pick<Car, "registrationDate" | "registrationExpires">
): { registrationDate: string | null; registrationExpires: string | null } {
  return {
    registrationDate: car.registrationDate ?? null,
    registrationExpires: car.registrationExpires ?? null,
  };
}

export function getRegistrationInfo(car: Car): RegistrationInfo {
  const { registrationDate, registrationExpires } = normalizeRegistrationFields(car);

  if (!registrationExpires) {
    return {
      carId: car.id,
      carName: car.name,
      brand: car.brand,
      image: car.image,
      quantity: car.quantity,
      registrationDate,
      registrationExpires,
      daysUntilExpiry: null,
      status: "missing",
    };
  }

  const today = startOfToday();
  const expiry = parseDateYmd(registrationExpires);
  const daysUntilExpiry = Math.round((expiry.getTime() - today.getTime()) / 86_400_000);

  let status: RegistrationStatus = "ok";
  if (daysUntilExpiry < 0) status = "expired";
  else if (daysUntilExpiry <= REGISTRATION_DUE_SOON_DAYS) status = "expiring_soon";

  return {
    carId: car.id,
    carName: car.name,
    brand: car.brand,
    image: car.image,
    quantity: car.quantity,
    registrationDate,
    registrationExpires,
    daysUntilExpiry,
    status,
  };
}

export function getFleetRegistration(cars: Car[]): RegistrationInfo[] {
  const statusOrder: Record<RegistrationStatus, number> = {
    expired: 0,
    expiring_soon: 1,
    missing: 2,
    ok: 3,
  };

  return cars
    .map(getRegistrationInfo)
    .sort((a, b) => {
      const byStatus = statusOrder[a.status] - statusOrder[b.status];
      if (byStatus !== 0) return byStatus;
      if (a.daysUntilExpiry === null && b.daysUntilExpiry === null) return 0;
      if (a.daysUntilExpiry === null) return 1;
      if (b.daysUntilExpiry === null) return -1;
      return a.daysUntilExpiry - b.daysUntilExpiry;
    });
}

export function getRegistrationSummary(cars: Car[]) {
  const items = getFleetRegistration(cars);
  return {
    expired: items.filter((i) => i.status === "expired").length,
    expiringSoon: items.filter((i) => i.status === "expiring_soon").length,
    missing: items.filter((i) => i.status === "missing").length,
    ok: items.filter((i) => i.status === "ok").length,
    items,
  };
}

export function addYearsToDateYmd(ymd: string, years: number): string {
  const date = parseDateYmd(ymd);
  date.setFullYear(date.getFullYear() + years);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getLocalTodayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function computeRenewedRegistration(
  car: Pick<Car, "registrationDate" | "registrationExpires">,
  years = 1
): { registrationDate: string; registrationExpires: string } {
  const today = getLocalTodayYmd();
  const base =
    car.registrationExpires && car.registrationExpires > today
      ? car.registrationExpires
      : today;

  return {
    registrationDate: today,
    registrationExpires: addYearsToDateYmd(base, years),
  };
}
