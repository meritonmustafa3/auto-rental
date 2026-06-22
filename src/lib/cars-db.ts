import type { Car, CarWithDisplay, Contract } from "./types";
import { normalizeCarImages } from "./car-images";
import { normalizeUnitDetails } from "./car-units";
import { getFleetDisplayStatus, getUnitAvailability, normalizeCarUnits } from "./availability";
import { computeRenewedRegistration, normalizeRegistrationFields } from "./registration";
import { normalizeServiceFields } from "./service-mileage";
import { nowIso, readJsonFile, slugify, writeJsonFile } from "./storage";

const CARS_FILE = "cars.json";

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

const SEED_CARS: Car[] = [
  withUnits({
    id: "bmw-530i",
    name: "530i M Sport",
    brand: "BMW",
    category: "luxury",
    pricePerDay: 120,
    image: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&q=80",
    seats: 5,
    transmission: "Automatic",
    fuel: "Petrol",
    features: ["Leather seats", "Navigation", "Parking sensors"],
    mileageKm: 48200,
    quantity: 3,
    maintenanceQuantity: 0,
    status: "available",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }),
  withUnits({
    id: "mercedes-gle",
    name: "GLE 450",
    brand: "Mercedes-Benz",
    category: "suv",
    pricePerDay: 145,
    image: "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&q=80",
    seats: 5,
    transmission: "Automatic",
    fuel: "Hybrid",
    features: ["Panoramic roof", "4MATIC", "Premium sound"],
    mileageKm: 31500,
    quantity: 2,
    maintenanceQuantity: 0,
    status: "available",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }),
  withUnits({
    id: "audi-a4",
    name: "A4 Premium",
    brand: "Audi",
    category: "luxury",
    pricePerDay: 95,
    image: "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&q=80",
    seats: 5,
    transmission: "Automatic",
    fuel: "Petrol",
    features: ["Virtual cockpit", "LED lights", "Cruise control"],
    mileageKm: 52800,
    quantity: 40,
    maintenanceQuantity: 0,
    status: "available",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }),
  withUnits({
    id: "toyota-corolla",
    name: "Corolla Hybrid",
    brand: "Toyota",
    category: "economy",
    pricePerDay: 45,
    image: "https://images.unsplash.com/photo-1623869675781-40aa68620c4e?w=800&q=80",
    seats: 5,
    transmission: "Automatic",
    fuel: "Hybrid",
    features: ["Fuel efficient", "Bluetooth", "Backup camera"],
    mileageKm: 22400,
    quantity: 8,
    maintenanceQuantity: 0,
    status: "available",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }),
  withUnits({
    id: "porsche-911",
    name: "911 Carrera",
    brand: "Porsche",
    category: "sports",
    pricePerDay: 280,
    image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&q=80",
    seats: 2,
    transmission: "Automatic",
    fuel: "Petrol",
    features: ["Sport exhaust", "PDK", "Premium interior"],
    mileageKm: 18900,
    quantity: 1,
    maintenanceQuantity: 0,
    status: "available",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }),
  withUnits({
    id: "range-rover",
    name: "Range Rover Sport",
    brand: "Land Rover",
    category: "suv",
    pricePerDay: 175,
    image: "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&q=80",
    seats: 5,
    transmission: "Automatic",
    fuel: "Diesel",
    features: ["Terrain response", "Heated seats", "Air suspension"],
    mileageKm: 67300,
    quantity: 2,
    maintenanceQuantity: 0,
    status: "available",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }),
];

async function readCarsRaw(): Promise<Car[]> {
  const raw = await readJsonFile(CARS_FILE, SEED_CARS);
  return raw.map((car) => withUnits(car as Car));
}

async function writeCars(cars: Car[]): Promise<void> {
  await writeJsonFile(CARS_FILE, cars.map((car) => withUnits(car)));
}

export async function getAllCars(): Promise<Car[]> {
  return readCarsRaw();
}

export async function getCarById(id: string): Promise<Car | undefined> {
  const cars = await readCarsRaw();
  return cars.find((car) => car.id === id);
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
  const cars = await readCarsRaw();
  const baseId = slugify(`${input.brand}-${input.name}`);
  let id = baseId;
  let counter = 1;
  while (cars.some((car) => car.id === id)) {
    id = `${baseId}-${counter++}`;
  }

  const now = nowIso();
  const car = withUnits({
    ...input,
    id,
    createdAt: now,
    updatedAt: now,
  });
  cars.push(car);
  await writeCars(cars);
  return car;
}

export async function updateCar(
  id: string,
  updates: Partial<Omit<Car, "id" | "createdAt">>
): Promise<Car | null> {
  const cars = await readCarsRaw();
  const index = cars.findIndex((car) => car.id === id);
  if (index === -1) return null;

  cars[index] = withUnits({
    ...cars[index],
    ...updates,
    updatedAt: nowIso(),
  });
  await writeCars(cars);
  return cars[index];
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
  const cars = await readCarsRaw();
  const next = cars.filter((car) => car.id !== id);
  if (next.length === cars.length) return false;
  await writeCars(next);
  return true;
}

export async function getCarsWithDisplay(
  contracts: Contract[],
  period?: { pickupDate: string; returnDate: string }
): Promise<CarWithDisplay[]> {
  const cars = await readCarsRaw();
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
