import type { Car } from "./types";

export const DEFAULT_SERVICE_INTERVAL_KM = 15_000;
export const SERVICE_DUE_SOON_KM = 2_000;

export type ServiceMileageStatus = "ok" | "due_soon" | "overdue";

export interface ServiceMileageInfo {
  carId: string;
  carName: string;
  brand: string;
  image: string;
  quantity: number;
  currentKm: number;
  lastServiceKm: number;
  serviceIntervalKm: number;
  nextServiceKm: number;
  kmUntilService: number;
  kmSinceService: number;
  progressPercent: number;
  status: ServiceMileageStatus;
}

export function normalizeServiceFields(car: Pick<Car, "mileageKm" | "lastServiceKm" | "serviceIntervalKm">): {
  lastServiceKm: number;
  serviceIntervalKm: number;
} {
  const serviceIntervalKm = car.serviceIntervalKm ?? DEFAULT_SERVICE_INTERVAL_KM;
  let lastServiceKm = car.lastServiceKm;

  if (lastServiceKm == null || !Number.isFinite(lastServiceKm)) {
    lastServiceKm =
      Math.floor(car.mileageKm / serviceIntervalKm) * serviceIntervalKm;
  }

  return { lastServiceKm, serviceIntervalKm };
}

export function getServiceMileageInfo(car: Car): ServiceMileageInfo {
  const { lastServiceKm, serviceIntervalKm } = normalizeServiceFields(car);
  const nextServiceKm = lastServiceKm + serviceIntervalKm;
  const kmSinceService = Math.max(0, car.mileageKm - lastServiceKm);
  const kmUntilService = nextServiceKm - car.mileageKm;
  const progressPercent = Math.round((kmSinceService / serviceIntervalKm) * 100);

  let status: ServiceMileageStatus = "ok";
  if (kmUntilService <= 0) status = "overdue";
  else if (kmUntilService <= SERVICE_DUE_SOON_KM) status = "due_soon";

  return {
    carId: car.id,
    carName: car.name,
    brand: car.brand,
    image: car.image,
    quantity: car.quantity,
    currentKm: car.mileageKm,
    lastServiceKm,
    serviceIntervalKm,
    nextServiceKm,
    kmUntilService,
    kmSinceService,
    progressPercent,
    status,
  };
}

export function getFleetServiceMileage(cars: Car[]): ServiceMileageInfo[] {
  const statusOrder: Record<ServiceMileageStatus, number> = {
    overdue: 0,
    due_soon: 1,
    ok: 2,
  };

  return cars
    .map(getServiceMileageInfo)
    .sort((a, b) => {
      const byStatus = statusOrder[a.status] - statusOrder[b.status];
      if (byStatus !== 0) return byStatus;
      return a.kmUntilService - b.kmUntilService;
    });
}

export function getServiceMileageSummary(cars: Car[]) {
  const items = getFleetServiceMileage(cars);
  return {
    overdue: items.filter((i) => i.status === "overdue").length,
    dueSoon: items.filter((i) => i.status === "due_soon").length,
    ok: items.filter((i) => i.status === "ok").length,
    items,
  };
}
