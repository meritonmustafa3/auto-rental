import type { Prisma } from "@prisma/client";
import type { Car, CarWithDisplay, Contract } from "./types";
import { normalizeCarImages } from "./car-images";
import { normalizeUnitDetails } from "./car-units";
import { getFleetDisplayStatus, getUnitAvailability, normalizeCarUnits } from "./availability";
import { computeRenewedRegistration, normalizeRegistrationFields } from "./registration";
import { normalizeServiceFields } from "./service-mileage";
import { prisma } from "./prisma";
import { mapCar } from "./prisma-mappers";
import { nowIso, slugify } from "./storage";

function withUnits(
  car: Partial<Car> & Pick<Car, "id" | "name" | "brand" | "category" | "pricePerDay" | "image" | "mileageKm">
): Car {
  const { quantity, maintenanceQuantity } = normalizeCarUnits(car as Car);
  const { lastServiceKm, serviceIntervalKm } = normalizeServiceFields(car as Car);
  const { registrationDate, registrationExpires } = normalizeRegistrationFields(car as Car);
  const { image, images } = normalizeCarImages(car as Car);
  const unitDetails = normalizeUnitDetails({ quantity, unitDetails: car.unitDetails });
  return {
    ...car,
    image,
    images,
    quantity,
    maintenanceQuantity,
    lastServiceKm,
    serviceIntervalKm,
    registrationDate,
    registrationExpires,
    unitDetails,
    status: maintenanceQuantity >= quantity ? "maintenance" : "available",
  } as Car;
}

function toPrismaCreate(car: Car) {
  const normalized = withUnits(car);
  return {
    id: normalized.id,
    name: normalized.name,
    brand: normalized.brand,
    category: normalized.category,
    pricePerDay: normalized.pricePerDay,
    image: normalized.image,
    images: normalized.images as unknown as Prisma.InputJsonValue,
    seats: normalized.seats,
    transmission: normalized.transmission,
    fuel: normalized.fuel,
    features: normalized.features as unknown as Prisma.InputJsonValue,
    mileageKm: normalized.mileageKm,
    lastServiceKm: normalized.lastServiceKm,
    serviceIntervalKm: normalized.serviceIntervalKm,
    registrationDate: normalized.registrationDate,
    registrationExpires: normalized.registrationExpires,
    unitDetails: normalized.unitDetails as unknown as Prisma.InputJsonValue,
    quantity: normalized.quantity,
    maintenanceQuantity: normalized.maintenanceQuantity,
    status: normalized.status,
    createdAt: new Date(normalized.createdAt),
    updatedAt: new Date(normalized.updatedAt),
  };
}

function toPrismaUpdate(updates: Partial<Omit<Car, "id" | "createdAt">>) {
  const data: Record<string, unknown> = { updatedAt: new Date() };
  if (updates.name !== undefined) data.name = updates.name;
  if (updates.brand !== undefined) data.brand = updates.brand;
  if (updates.category !== undefined) data.category = updates.category;
  if (updates.pricePerDay !== undefined) data.pricePerDay = updates.pricePerDay;
  if (updates.image !== undefined) data.image = updates.image;
  if (updates.images !== undefined) data.images = updates.images;
  if (updates.seats !== undefined) data.seats = updates.seats;
  if (updates.transmission !== undefined) data.transmission = updates.transmission;
  if (updates.fuel !== undefined) data.fuel = updates.fuel;
  if (updates.features !== undefined) data.features = updates.features;
  if (updates.mileageKm !== undefined) data.mileageKm = updates.mileageKm;
  if (updates.lastServiceKm !== undefined) data.lastServiceKm = updates.lastServiceKm;
  if (updates.serviceIntervalKm !== undefined) data.serviceIntervalKm = updates.serviceIntervalKm;
  if (updates.registrationDate !== undefined) data.registrationDate = updates.registrationDate;
  if (updates.registrationExpires !== undefined) data.registrationExpires = updates.registrationExpires;
  if (updates.unitDetails !== undefined) data.unitDetails = updates.unitDetails;
  if (updates.quantity !== undefined) data.quantity = updates.quantity;
  if (updates.maintenanceQuantity !== undefined) data.maintenanceQuantity = updates.maintenanceQuantity;
  if (updates.status !== undefined) data.status = updates.status;
  return data;
}

export async function getAllCars(): Promise<Car[]> {
  const records = await prisma.car.findMany({ orderBy: { brand: "asc" } });
  return records.map((record) => withUnits(mapCar(record)));
}

export async function getCarById(id: string): Promise<Car | undefined> {
  const record = await prisma.car.findUnique({ where: { id } });
  return record ? withUnits(mapCar(record)) : undefined;
}

export async function createCar(
  input: Omit<
    Car,
    | "id"
    | "createdAt"
    | "updatedAt"
    | "lastServiceKm"
    | "serviceIntervalKm"
    | "registrationDate"
    | "registrationExpires"
  > & {
    lastServiceKm?: number;
    serviceIntervalKm?: number;
    registrationDate?: string | null;
    registrationExpires?: string | null;
  }
): Promise<Car> {
  const existing = await prisma.car.findMany({ select: { id: true } });
  const baseId = slugify(`${input.brand}-${input.name}`);
  let id = baseId;
  let counter = 1;
  while (existing.some((car) => car.id === id)) {
    id = `${baseId}-${counter++}`;
  }

  const now = nowIso();
  const car = withUnits({
    ...input,
    id,
    createdAt: now,
    updatedAt: now,
  });

  const record = await prisma.car.create({ data: toPrismaCreate(car) });
  return withUnits(mapCar(record));
}

export async function updateCar(
  id: string,
  updates: Partial<Omit<Car, "id" | "createdAt">>
): Promise<Car | null> {
  const existing = await prisma.car.findUnique({ where: { id } });
  if (!existing) return null;

  const merged = withUnits({
    ...mapCar(existing),
    ...updates,
    updatedAt: nowIso(),
  });

  const record = await prisma.car.update({
    where: { id },
    data: {
      ...toPrismaUpdate(updates),
      images: merged.images as unknown as Prisma.InputJsonValue,
      features: merged.features as unknown as Prisma.InputJsonValue,
      unitDetails: merged.unitDetails as unknown as Prisma.InputJsonValue,
      quantity: merged.quantity,
      maintenanceQuantity: merged.maintenanceQuantity,
      status: merged.status,
      lastServiceKm: merged.lastServiceKm,
      serviceIntervalKm: merged.serviceIntervalKm,
      registrationDate: merged.registrationDate,
      registrationExpires: merged.registrationExpires,
      image: merged.image,
    },
  });

  return withUnits(mapCar(record));
}

export async function markCarServiced(id: string): Promise<Car | null> {
  const car = await getCarById(id);
  if (!car) return null;
  return updateCar(id, { lastServiceKm: car.mileageKm });
}

export async function renewCarRegistration(
  id: string,
  years = 1
): Promise<Car | null> {
  const car = await getCarById(id);
  if (!car) return null;

  const dates = computeRenewedRegistration(car, years);

  return updateCar(id, {
    registrationDate: dates.registrationDate,
    registrationExpires: dates.registrationExpires,
  });
}

export async function deleteCar(id: string): Promise<boolean> {
  try {
    await prisma.car.delete({ where: { id } });
    return true;
  } catch {
    return false;
  }
}

export async function getCarsWithDisplay(
  contracts: Contract[],
  period?: { pickupDate: string; returnDate: string }
): Promise<CarWithDisplay[]> {
  const cars = await getAllCars();
  return cars.map((car) => {
    const units = getUnitAvailability(car, contracts, period);
    const displayStatus = getFleetDisplayStatus(car, contracts);
    return {
      ...car,
      displayStatus,
      totalUnits: units.total,
      availableUnits: units.available,
      bookedUnits: units.booked,
      maintenanceUnits: units.inMaintenance,
    };
  });
}
