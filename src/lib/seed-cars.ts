import type { Prisma } from "@prisma/client";
import type { Car } from "./types";
import { normalizeCarImages } from "./car-images";
import { normalizeUnitDetails } from "./car-units";
import { normalizeCarUnits } from "./availability";
import { normalizeRegistrationFields } from "./registration";
import { normalizeServiceFields } from "./service-mileage";
import { nowIso } from "./storage";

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

export const SEED_CARS: Car[] = [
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

export function carToPrismaData(car: Car): Prisma.CarCreateInput {
  return {
    id: car.id,
    name: car.name,
    brand: car.brand,
    category: car.category,
    pricePerDay: car.pricePerDay,
    image: car.image,
    images: car.images as unknown as Prisma.InputJsonValue,
    seats: car.seats,
    transmission: car.transmission,
    fuel: car.fuel,
    features: car.features as unknown as Prisma.InputJsonValue,
    mileageKm: car.mileageKm,
    lastServiceKm: car.lastServiceKm,
    serviceIntervalKm: car.serviceIntervalKm,
    registrationDate: car.registrationDate,
    registrationExpires: car.registrationExpires,
    unitDetails: car.unitDetails as unknown as Prisma.InputJsonValue,
    quantity: car.quantity,
    maintenanceQuantity: car.maintenanceQuantity,
    status: car.status,
    createdAt: new Date(car.createdAt),
    updatedAt: new Date(car.updatedAt),
  };
}
